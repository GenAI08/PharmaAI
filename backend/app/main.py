# main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import (
    forecast,
    dashboard,
    scenario,
    explainer,
    approval,
    agent_forecast,
)
from app.vectorstore.drive_faiss_index import load_and_index_from_drive
from dotenv import load_dotenv

# === Load Environment ===
load_dotenv()

# === Optional: Gemini API Key Setup (if needed globally) ===
import google.generativeai as genai
genai.configure(api_key="AIzaSyAyFQBBk0S-Tp1RvfPLvBFpBOc1QKZJWGM")

# === Initialize App ===
app = FastAPI(
    title="Pharma Forecasting Agentic AI",
    description="Autonomous system for drug demand forecasting and scenario planning using LLMs and ML.",
    version="1.0.0",
)

# === CORS for Frontend ===
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# === Health Check ===
@app.get("/")
async def root():
    return {"message": "Pharma Forecasting Agentic AI is live 🚀"}

# === Include Routes ===
app.include_router(forecast.router, prefix="/api/forecast", tags=["Forecasting (Manual + Autonomous)"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["Dashboard"])
app.include_router(scenario.router, prefix="/api/scenario", tags=["Scenario"])
app.include_router(explainer.router, prefix="/api", tags=["Explainability"])
app.include_router(approval.router, prefix="/api/compliance", tags=["Compliance"])
app.include_router(agent_forecast.router, prefix="/api/agent", tags=["Agentic Intelligence"])

# === Startup: Drive Sync & FAISS Indexing ===
@app.on_event("startup")
def build_index_on_start():
    print("🔍 Syncing & indexing Google Drive documents for RAG...")
    try:
        msg = load_and_index_from_drive()
        print(f"✅ Drive indexing complete: {msg}")
    except Exception as e:
        print(f"❌ Failed to build FAISS index: {e}")

    print("📡 Endpoints available:")
    print("  - POST /api/forecast/run         [Manual Forecast Upload]")
    print("  - POST /api/forecast/run/auto    [Autonomous Forecasting Agent]")
    print("  - POST /api/agent/forecast/agent [Agentic RAG Forecast Reasoning]")
