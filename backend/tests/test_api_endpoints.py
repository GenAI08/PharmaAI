# Endpoint tests
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_forecast_run():
    response = client.post("/api/forecast/run", json={
        "model_name": "XGBoost",
        "date_range": ["2023-01-01", "2023-06-01"],
        "target": "Drug Demand"
    })
    assert response.status_code == 200
    assert "forecast_data" in response.json()
