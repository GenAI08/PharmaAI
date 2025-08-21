# Clinical data schemas
from pydantic import BaseModel
from typing import Optional

class PatientRecord(BaseModel):
    patient_id: str
    apoc3_level: float
    age: int
    condition: Optional[str] = None
