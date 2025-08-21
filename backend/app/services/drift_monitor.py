# Data drift monitoring and retraining triggers
import pandas as pd
from scipy.stats import ks_2samp
from app.core.logger import logger

# Threshold: if p-value < 0.05, we assume drift
DRIFT_THRESHOLD = 0.05

def detect_drift(reference_df: pd.DataFrame, new_df: pd.DataFrame) -> dict:
    drift_results = {}

    # Compare common columns
    common_cols = list(set(reference_df.columns) & set(new_df.columns))

    for col in common_cols:
        try:
            ref_values = reference_df[col].dropna()
            new_values = new_df[col].dropna()

            if pd.api.types.is_numeric_dtype(ref_values):
                stat, p_value = ks_2samp(ref_values, new_values)
                drift_results[col] = {
                    "p_value": round(p_value, 4),
                    "drift": p_value < DRIFT_THRESHOLD
                }
        except Exception as e:
            logger.warning(f"Drift detection failed for column {col}: {e}")
            continue

    return drift_results

def should_trigger_retraining(drift_report: dict) -> bool:
    drift_count = sum(1 for result in drift_report.values() if result["drift"])
    return drift_count > 0  # Customize logic here if needed
