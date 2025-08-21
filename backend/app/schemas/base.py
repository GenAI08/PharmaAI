# Shared schema base classes
from pydantic import BaseModel

class AppBaseModel(BaseModel):
    class Config:
        orm_mode = True
