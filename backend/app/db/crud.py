from sqlalchemy.orm import Session
from app.db import models
from datetime import datetime
import json

# -----------------------------
# ForecastResult CRUD
# -----------------------------

def create_forecast(db: Session, model_name: str, forecast_data: dict):
    record = models.ForecastResult(
        model_name=model_name,
        forecast_json=json.dumps(forecast_data),
        timestamp=datetime.utcnow()
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record

def get_all_forecasts(db: Session):
    return db.query(models.ForecastResult).order_by(models.ForecastResult.timestamp.desc()).all()

# -----------------------------
# Scenario Logs CRUD
# -----------------------------

def log_scenario(db: Session, event_type: str, summary: str):
    log = models.ScenarioLog(
        event_type=event_type,
        summary=summary,
        created_at=datetime.utcnow()
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log
