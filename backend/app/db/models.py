from sqlalchemy import Column, Integer, String, Float, Text, Boolean, DateTime
from sqlalchemy.sql import func
from app.db.database import Base

# -------------------------------
# Forecast results table
# -------------------------------

# app/db/models.py

class ForecastResult(Base):
    __tablename__ = "forecast_results"

    id = Column(Integer, primary_key=True, index=True)
    model_name = Column(String)
    forecast_target = Column(String)
    target_column = Column(String)
    features_used = Column(String)
    forecast_json = Column(Text)
    accuracy = Column(Float)
    error_category = Column(String)  # ✅ NEW
    ljung_box_p_value = Column(Float)  # ✅ NEW
    residuals_independent = Column(Boolean)  # ✅ NEW
    notes = Column(String, nullable=True)
    filename = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())  # ✅ Useful if not present

# -------------------------------
# Scenario summaries table (GenAI)
# -------------------------------

class ScenarioLog(Base):
    __tablename__ = "scenario_logs"
    id = Column(Integer, primary_key=True, index=True)
    event_type = Column(String)
    summary = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

# -------------------------------
# Upload logs table
# -------------------------------

class UploadLog(Base):
    __tablename__ = "upload_logs"
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String)
    status = Column(String)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())

# -------------------------------
# Governance logs table
# -------------------------------

class GovernanceLog(Base):
    __tablename__ = "governance_logs"
    id = Column(Integer, primary_key=True, index=True)
    action = Column(String)
    user = Column(String)
    override_flag = Column(Boolean, default=False)
    notes = Column(Text)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

# -------------------------------
# Users table (for auth roles)
# -------------------------------

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True)
    hashed_password = Column(String)
    role = Column(String, default="analyst")
    is_active = Column(Boolean, default=True)

# -------------------------------
# Explainability results (optional)
# -------------------------------

class ExplainabilityResult(Base):
    __tablename__ = "explain_results"
    id = Column(Integer, primary_key=True, index=True)
    sample_index = Column(Integer)
    shap_values = Column(Text)
    base_value = Column(Float)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ✅ 1. Settings Table
class UserSetting(Base):
    __tablename__ = "user_settings"
    id = Column(Integer, primary_key=True, index=True)
    key = Column(String, unique=True, nullable=False)
    value = Column(String, nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now())


# ✅ 3. Data Source Health / Status
class DataSourceStatus(Base):
    __tablename__ = "dashboard_status"
    id = Column(Integer, primary_key=True)
    source_name = Column(String, nullable=False)
    status = Column(String)  # e.g., "active", "offline", "error"
    last_checked = Column(DateTime(timezone=True), server_default=func.now())
    
class DashboardMetric(Base):
    __tablename__ = "dashboard_metrics"

    id = Column(Integer, primary_key=True, index=True)
    total_patients = Column(Integer)
    forecast_accuracy = Column(String)
    last_model_update = Column(DateTime)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())
