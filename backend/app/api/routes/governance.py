# Governance and logging routes
from fastapi import APIRouter
from datetime import datetime
from app.services.compliance_service import export_decision_log_to_pdf

router = APIRouter()

# Mock log entries
logs = [
    {"timestamp": str(datetime.now()), "action": "Ran Forecast", "user": "demo_user"},
    {"timestamp": str(datetime.now()), "action": "Overrode Agent Suggestion", "user": "reviewer_1"},
]

@router.get("/logs")
def get_governance_logs():
    return {"logs": logs}

@router.get("/export")
def export_logs():
    file_path = export_decision_log_to_pdf(logs)
    return {"pdf_path": file_path}
