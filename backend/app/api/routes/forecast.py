from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Optional
from io import BytesIO
import pandas as pd
import numpy as np
import os
import json
import shutil
import logging

logger = logging.getLogger(__name__)

from app.api.dependencies import get_db
from app.db.models import UploadLog, ForecastResult
from app.core.forecast_agent import ForecastAgent
from app.services.forecast_validation import run_forecast_validation

router = APIRouter()

@router.post("/run")
async def run_forecast_with_upload(
    file: UploadFile = File(...),
    forecast_target: str = Form(...),
    model_type: str = Form(...),
    date_range: str = Form(""),
    db: Session = Depends(get_db)
):
    return await _run_forecast(
        file=file,
        forecast_target=forecast_target,
        date_range=date_range,
        db=db,
        model_type=model_type
    )

@router.post("/run/auto")
async def auto_forecast(
    file: Optional[UploadFile] = File(None),
    forecast_target: str = Form(...),
    date_range: str = Form(""),
    db: Session = Depends(get_db)
):
    if file:
        file_bytes = await file.read()
        try:
            temp_df = pd.read_csv(BytesIO(file_bytes), engine="python", on_bad_lines='skip')
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Uploaded file error: {str(e)}")
    else:
        data_dir = os.path.join("app", "data")
        fallback_df = None
        for fname in os.listdir(data_dir):
            if fname.endswith(".csv"):
                try:
                    df = pd.read_csv(os.path.join(data_dir, fname), engine="python", on_bad_lines='skip')
                    if forecast_target in df.columns and pd.api.types.is_numeric_dtype(df[forecast_target]):
                        fallback_df = df
                        break
                except Exception:
                    continue
        if fallback_df is None:
            raise HTTPException(status_code=404, detail=f"Target '{forecast_target}' not found in any internal dataset.")
        temp_df = fallback_df

    num_features = len(temp_df.columns) - 1
    has_seasonality = forecast_target.lower() in ["sales", "demand", "revenue", "pc_gdp"]
    has_missing = temp_df.isnull().sum().sum() > 0

    if has_seasonality and num_features <= 4:
        model_type = "Prophet"
    elif has_seasonality and num_features > 4:
        model_type = "Hybrid"
    elif not has_seasonality and not has_missing:
        model_type = "XGBoost"
    else:
        model_type = "ARIMA"

    if not file:
        file = UploadFile(
            filename="autonomous_internal.csv",
            file=BytesIO(temp_df.to_csv(index=False).encode("utf-8"))
        )
    else:
        file.file.seek(0)

    return await _run_forecast(
        file=file,
        forecast_target=forecast_target,
        date_range=date_range,
        db=db,
        model_type=model_type
    )

async def _run_forecast(file, forecast_target, date_range, db, model_type):
    timestamped_name = f"{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{file.filename}"
    file_path = os.path.join("app", "data", timestamped_name)

    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    db.add(UploadLog(filename=timestamped_name))
    db.commit()

    try:
        df = pd.read_csv(file_path, encoding="utf-8", engine="python", on_bad_lines='skip')
    except UnicodeDecodeError:
        df = pd.read_csv(file_path, encoding="ISO-8859-1", engine="python", on_bad_lines='skip')

    if df.empty:
        raise HTTPException(status_code=400, detail="CSV is empty.")

    if forecast_target not in df.columns:
        raise HTTPException(status_code=400, detail=f"Target column '{forecast_target}' not found.")

    df[forecast_target] = pd.to_numeric(df[forecast_target], errors='coerce')
    df = df.dropna(subset=[forecast_target])
    if df.empty:
        raise HTTPException(status_code=400, detail=f"No valid numeric data found in target column '{forecast_target}'.")

    if len(df) < 30:
        raise HTTPException(status_code=400, detail=f"Insufficient data points. Need at least 30 rows, got {len(df)}.")

    date_col = None
    date_col_candidates = ["Date", "ds", "Time", "date", "timestamp"]
    for col in df.columns:
        if col.lower() in [c.lower() for c in date_col_candidates]:
            df[col] = pd.to_datetime(df[col], errors='coerce')
            if not df[col].isnull().all():
                date_col = col
                break

    if not date_col:
        df['date'] = pd.date_range(end=datetime.now().date(), periods=len(df))
        date_col = 'date'

    df[date_col] = pd.to_datetime(df[date_col], errors='coerce')
    df = df.dropna(subset=[date_col])
    df = df.sort_values(date_col)

    start_date = datetime.strptime(date_range, "%Y-%m-%d").date() if date_range else df[date_col].max().date() + timedelta(days=1)

    historical_data = df[df[date_col].dt.date < start_date]
    if len(historical_data) < 30:
        raise HTTPException(status_code=400, detail=f"Insufficient historical data before {start_date}. Need at least 30 days, got {len(historical_data)}.")

    agent = ForecastAgent(df, forecast_target=forecast_target, model_type=model_type, start_date=str(start_date))
    result = agent.run()

    validation_df = df[df[date_col].dt.date < start_date].tail(7)
    actual_values = validation_df[forecast_target].values

    predicted_values = []
    if isinstance(result["forecast"], dict):
        predicted_values = [float(v) for v in list(result["forecast"].values())[:7]]
    elif isinstance(result["forecast"], list):
        predicted_values = [float(p.get("yhat", p.get("value", p))) for p in result["forecast"][:7]]

    validation_summary = run_forecast_validation(
        actual_values.tolist(),
        predicted_values
    ) if len(actual_values) and len(predicted_values) else {
        "status": "skipped",
        "error": "Empty actual or predicted values"
    }

    record = ForecastResult(
        model_name=result.get("model_used", model_type),
        forecast_target=forecast_target,
        target_column=forecast_target,
        features_used=",".join(df.columns.drop(forecast_target, errors='ignore')),
        forecast_json=json.dumps(result["forecast"]),
        accuracy=validation_summary.get("accuracy"),
        filename=timestamped_name
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "id": record.id,
        "filename_used": timestamped_name,
        "model_requested": model_type,
        "model_used": result.get("model_used", model_type),
        "forecast_target": forecast_target,
        "features_used": df.columns.drop(forecast_target, errors='ignore').tolist(),
        "target_column": forecast_target,
        "start_date": str(start_date),
        "forecast": result["forecast"],
        "explanation": result.get("explanation", ""),
        "accuracy": validation_summary.get("accuracy"),
        "error_category": validation_summary.get("error_category"),
        "validation": validation_summary,
        "residual_plot": validation_summary.get("residual_plot_base64"),
        "pit_plot": validation_summary.get("pit_plot_base64"),
        "ljung_box": validation_summary.get("ljung_box")
    }
