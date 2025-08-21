# app/api/routes/explainer.py

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.api.dependencies import get_db
from app.db.models import ForecastResult
from app.models.explainer import explain_prediction
import xgboost as xgb
import pandas as pd
import json

router = APIRouter()

# ✅ Define expected features explicitly
class FeatureInput(BaseModel):
    ApoC3: float
    Age: float

class SHAPRequest(BaseModel):
    sample_index: int
    features: FeatureInput

@router.post("/shap")
def explain_shap(req: SHAPRequest, db: Session = Depends(get_db)):
    try:
        # Load latest forecast for context
        latest = db.query(ForecastResult).order_by(ForecastResult.id.desc()).first()
        if not latest:
            raise HTTPException(status_code=404, detail="No forecast data found.")

        # ✅ Convert features to dict
        feature_dict = req.features.dict()

        # Simulate input dataset
        X = pd.DataFrame([feature_dict for _ in range(3)])
        y = [100, 200, 300]  # Dummy target values

        # Train a dummy model for SHAP
        model = xgb.XGBRegressor()
        model.fit(X, y)

        # Run SHAP explanation
        result = explain_prediction(model, X, req.sample_index)

        return {
            "sample_index": req.sample_index,
            "explanation": result
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"SHAP error: {str(e)}")
