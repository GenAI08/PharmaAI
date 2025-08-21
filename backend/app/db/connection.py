from app.db.database import engine
from app.db import models

def init_db():
    print("Creating tables in PostgreSQL...")
    models.Base.metadata.create_all(bind=engine)
    print("✅ All tables created successfully.")

if __name__ == "__main__":
    init_db()
