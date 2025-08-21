from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

from app.agentic.agents.forecast_agent import get_agent
from app.services.forecast_validation import run_forecast_validation  # ✅ CORRECT function

router = APIRouter()

class AgentPrompt(BaseModel):
    prompt: str
    context: Optional[str] = ""
    simulate: Optional[str] = ""

@router.post("/forecast/agent")
def agentic_forecast(cfg: AgentPrompt):
    agent = get_agent()
    response = agent(prompt=cfg.prompt, context=cfg.context, simulate=cfg.simulate)

    if "error" in response:
        return {"error": response["error"]}

    # ✅ Extract forecast output if available
    forecast_data = response.get("forecast", None)
    actuals = response.get("actuals", [])  # Only works if actuals included
    validation_result = None

    if forecast_data and isinstance(forecast_data, list) and actuals:
        # Extract values if forecast is in dict format
        y_pred = [point["yhat"] for point in forecast_data if "yhat" in point]
        y_true = actuals[:len(y_pred)]  # Ensure equal length
        validation_result = run_forecast_validation(y_true, y_pred)

    return {
        "narrative": response["narrative"],
        "reasoning_trace": response.get("reasoning_trace", ""),
        "sources": response.get("sources", ""),
        "memory_ids": response.get("memory_ids", []),
        "validation": validation_result  # ✅ Include validation feedback
    }
