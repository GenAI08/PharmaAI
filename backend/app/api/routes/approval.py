from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.models import ForecastResult
from app.api.dependencies import get_db
from datetime import datetime

router = APIRouter()

@router.post("/approve/{forecast_id}")
def approve_forecast(forecast_id: int, db: Session = Depends(get_db)):
    forecast = db.query(ForecastResult).filter(ForecastResult.id == forecast_id).first()
    if not forecast:
        return {"status": "Not Found"}
    forecast.notes = f"✅ Approved by admin at {datetime.now()}"
    db.commit()
    return {"status": "Approved"}

