# Forecast request/response schemas
from pydantic import BaseModel
from typing import List, Optional

class ForecastRequest(BaseModel):
    model_name: str
    date_range: List[str]  # ['2023-01-01', '2023-06-01']
    target: str  # e.g., "Drug Demand"

class ForecastResultResponse(BaseModel):
    model_name: str
    forecast_data: dict
    message: Optional[str] = "Forecast successfully generated"
