# Shared dependencies (auth, db, etc.)
from fastapi import Depends
from app.core.security import get_current_user
from app.db.database import SessionLocal

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def auth_required(user=Depends(get_current_user)):
    return user
