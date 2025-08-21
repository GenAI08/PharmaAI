# Forecast model tests
from app.services.forecast_service import run_forecast

def test_run_forecast():
    result = run_forecast("XGBoost", ["2023-01-01", "2023-06-01"], "Demand")
    assert isinstance(result, dict)
    assert len(result) > 0
