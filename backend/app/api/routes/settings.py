from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/settings", tags=["Settings"])

class UserSettings(BaseModel):
    preferred_model: str
    auto_run: bool
    genai_enabled: bool

# mock user setting
settings = UserSettings(preferred_model="XGBoost", auto_run=True, genai_enabled=False)

@router.get("")
def get_settings():
    return settings

@router.post("")
def update_settings(new_settings: UserSettings):
    global settings
    settings = new_settings
    return settings
