# Retrain models script
from app.services.forecast_service import run_forecast

def retrain():
    print("Retraining model with latest data...")
    result = run_forecast("XGBoost", ["2023-01-01", "2023-06-01"], "Drug Demand")
    print("Retraining complete. Sample result:", result)

if __name__ == "__main__":
    retrain()
