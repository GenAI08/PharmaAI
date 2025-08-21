from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from datetime import datetime
import random
import json
import re
from typing import Dict, Optional
from app.db.models import UploadLog
from sqlalchemy.orm import Session
from fastapi import Depends
from app.api.dependencies import get_db
import pandas as pd
import os
from google.generativeai import GenerativeModel
import google.generativeai as genai
import logging

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configure Google GenAI - Move to environment variables
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
if not GOOGLE_API_KEY:
    raise ValueError("GOOGLE_API_KEY environment variable is required")

genai.configure(api_key=GOOGLE_API_KEY)
model = GenerativeModel("gemini-1.5-flash")

router = APIRouter()

class ScenarioConfig(BaseModel):
    apoc3_threshold: float
    drug_launch_date: str
    pricing_factor: float
    market_event: str

class ScenarioResponse(BaseModel):
    filename_used: str
    baseline: Dict[str, float]
    scenario_forecast: Dict[str, float]
    narrative: str
    risk_level: str
    confidence_score: float

def extract_json_from_response(text: str) -> Optional[Dict]:
    """Extract JSON from LLM response text"""
    try:
        # Try to parse the entire response as JSON first
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    
    # Look for JSON block in markdown format
    json_match = re.search(r'```json\s*(\{.*?\})\s*```', text, re.DOTALL)
    if json_match:
        try:
            return json.loads(json_match.group(1))
        except json.JSONDecodeError:
            pass
    
    # Look for JSON object in the text
    json_match = re.search(r'\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}', text, re.DOTALL)
    if json_match:
        try:
            return json.loads(json_match.group(0))
        except json.JSONDecodeError:
            pass
    
    return None

def create_fallback_response(baseline_forecast: Dict[str, float], config: ScenarioConfig) -> Dict:
    """Create a fallback response when LLM fails"""
    # Apply some basic adjustments based on config
    scenario_forecast = {}
    for key, value in baseline_forecast.items():
        adjustment = random.uniform(-10, 10) * config.pricing_factor
        scenario_forecast[key] = round(value + adjustment, 2)
    
    return {
        "scenario_forecast": scenario_forecast,
        "narrative": f"Scenario simulation with {config.market_event} event, drug launch on {config.drug_launch_date}, and pricing factor {config.pricing_factor}. APOC3 threshold set to {config.apoc3_threshold}.",
        "risk_level": "Medium",
        "confidence_score": 0.6
    }

def validate_llm_response(parsed_response: Dict) -> Dict:
    """Validate and clean LLM response"""
    required_fields = ["scenario_forecast", "narrative", "risk_level", "confidence_score"]
    
    # Check required fields
    for field in required_fields:
        if field not in parsed_response:
            raise ValueError(f"Missing required field: {field}")
    
    # Validate risk_level
    valid_risk_levels = ["Low", "Medium", "High"]
    if parsed_response["risk_level"] not in valid_risk_levels:
        parsed_response["risk_level"] = "Medium"
    
    # Validate confidence_score
    try:
        confidence = float(parsed_response["confidence_score"])
        if not 0 <= confidence <= 1:
            parsed_response["confidence_score"] = 0.5
    except (ValueError, TypeError):
        parsed_response["confidence_score"] = 0.5
    
    # Ensure scenario_forecast is a dict
    if not isinstance(parsed_response["scenario_forecast"], dict):
        raise ValueError("scenario_forecast must be a dictionary")
    
    return parsed_response

@router.post("/simulate", response_model=ScenarioResponse)
def simulate_scenario(config: ScenarioConfig, db: Session = Depends(get_db)):
    """
    Simulate pharmaceutical scenarios using uploaded data and LLM analysis
    """
    try:
        # Load the latest uploaded CSV file
        latest_log = db.query(UploadLog).order_by(UploadLog.uploaded_at.desc()).first()
        if not latest_log:
            raise HTTPException(status_code=404, detail="No uploaded data found.")
        
        file_path = os.path.join("app", "data", latest_log.filename)
        
        # Read and validate CSV
        try:
            df = pd.read_csv(file_path)
            if df.empty:
                raise HTTPException(status_code=400, detail="CSV file is empty")
        except Exception as e:
            logger.error(f"Failed to read CSV: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Failed to read CSV: {str(e)}")
        
        # Derive baseline forecast from latest data
        numeric_columns = df.select_dtypes(include=['number']).columns
        if len(numeric_columns) == 0:
            raise HTTPException(status_code=400, detail="No numeric columns found in CSV")
        
        recent_data = df[numeric_columns].mean().to_dict()
        baseline_forecast = {
            k: round(v + random.uniform(-5, 5), 2) 
            for k, v in recent_data.items() 
            if pd.notna(v)
        }
        
        # Create improved LLM prompt
        sample_data = df.head(3).to_dict('records') if len(df) > 0 else []
        
        prompt = f"""
        You are a pharmaceutical scenario simulation expert. Analyze the following dataset and scenario configuration to generate predictions.

        Dataset Information:
        - Columns: {list(df.columns)}
        - Sample data: {sample_data}
        - Baseline forecast: {baseline_forecast}

        Scenario Configuration:
        - APOC3 threshold: {config.apoc3_threshold}
        - Drug launch date: {config.drug_launch_date}
        - Pricing factor: {config.pricing_factor}
        - Market event: {config.market_event}

        Please provide a JSON response with the following structure:
        {{
            "scenario_forecast": {{
                "feature1": adjusted_numeric_value,
                "feature2": adjusted_numeric_value
            }},
            "narrative": "Detailed explanation of the scenario impact and reasoning",
            "risk_level": "Low" or "Medium" or "High",
            "confidence_score": numeric_value_between_0_and_1
        }}

        Ensure all numeric values in scenario_forecast are realistic adjustments from the baseline.
        """
        
        # Generate LLM response with error handling
        try:
            response = model.generate_content(
                prompt,
                generation_config={
                    "temperature": 0.3,
                    "max_output_tokens": 1000,
                }
            )
            
            if not response or not response.text:
                raise Exception("Empty response from LLM")
            
            logger.info(f"LLM Response: {response.text}")
            
        except Exception as e:
            logger.error(f"LLM generation error: {str(e)}")
            # Use fallback response
            parsed_response = create_fallback_response(baseline_forecast, config)
            
            return ScenarioResponse(
                filename_used=latest_log.filename,
                baseline=baseline_forecast,
                **parsed_response
            )
        
        # Parse LLM response
        parsed_response = extract_json_from_response(response.text)
        
        if not parsed_response:
            logger.warning("Failed to parse LLM response, using fallback")
            parsed_response = create_fallback_response(baseline_forecast, config)
        else:
            try:
                parsed_response = validate_llm_response(parsed_response)
            except ValueError as e:
                logger.warning(f"Invalid LLM response: {str(e)}, using fallback")
                parsed_response = create_fallback_response(baseline_forecast, config)
        
        return ScenarioResponse(
            filename_used=latest_log.filename,
            baseline=baseline_forecast,
            **parsed_response
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error in simulate_scenario: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")
