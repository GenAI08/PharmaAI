from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.api.dependencies import get_db
from app.db.models import ForecastResult, UploadLog
import json

router = APIRouter()

@router.get("/metrics")
def get_dashboard_metrics(db: Session = Depends(get_db)):
    total_uploads = db.query(UploadLog).count()
    total_forecasts = db.query(ForecastResult).count()

    latest_run = (
        db.query(ForecastResult)
        .order_by(ForecastResult.id.desc())  # Using ID to simulate latest
        .first()
    )

    if not latest_run:
        return {
            "total_uploads": total_uploads,
            "total_forecasts": total_forecasts,
            "last_model_update": "N/A",
            "latest_model": "N/A",
            "forecast_target": "N/A",
            "target_column": "N/A",
            "features_used": "N/A",
            "accuracy": "N/A",
            "error_category": "N/A",
            "ljung_box_p_value": None,
            "residuals_independent": None
        }

    # Parse notes if available (assuming it contains validation details)
    notes_dict = {}
    if latest_run.notes:
        try:
            notes_dict = json.loads(latest_run.notes)
        except Exception:
            pass

    return {
        "total_uploads": total_uploads,
        "total_forecasts": total_forecasts,
        "last_model_update": f"Forecast #{latest_run.id}",
        "latest_model": latest_run.model_name,
        "forecast_target": latest_run.forecast_target,
        "target_column": latest_run.target_column,
        "features_used": latest_run.features_used,
        "accuracy": (
            f"{latest_run.accuracy:.2f}%" if latest_run.accuracy is not None else "N/A"
        ),
        "error_category": notes_dict.get("error_category", "N/A"),
        "ljung_box_p_value": notes_dict.get("ljung_box_p_value"),
        "residuals_independent": notes_dict.get("residuals_independent")
    }
    
@router.get("/history")
def get_forecast_history(db: Session = Depends(get_db)):
    results = db.query(ForecastResult).order_by(ForecastResult.id.desc()).all()
    
    history = []

    for r in results:
        try:
            notes_dict = json.loads(r.notes) if r.notes else {}
        except Exception:
            notes_dict = {}

        history.append({
            "id": r.id,
            "model_name": r.model_name,
            "forecast_target": r.forecast_target,
            "features_used": r.features_used,
            "accuracy": f"{r.accuracy:.2f}%" if r.accuracy else "N/A",
            "filename": getattr(r, "filename", "N/A"),
            "notes": r.notes or "No notes",
            "error_category": notes_dict.get("error_category", "N/A"),
            "ljung_box_p_value": notes_dict.get("ljung_box_p_value"),
            "residuals_independent": notes_dict.get("residuals_independent")
        })

    return history
