# Scenario planning schemas
from pydantic import BaseModel
from typing import Optional

class ScenarioInput(BaseModel):
    event_type: str  # e.g., "Competitor Launch"
    impact_level: float  # 0.0 to 1.0
    apoc3_threshold: Optional[float]
    pricing_change: Optional[float]
