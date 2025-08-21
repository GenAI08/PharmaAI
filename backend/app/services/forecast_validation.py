# app/services/forecast_validation.py

import numpy as np
import matplotlib.pyplot as plt
import io
import base64
from typing import List, Dict, Any, Tuple, Optional
import pandas as pd
from statsmodels.stats.diagnostic import acorr_ljungbox
from statsmodels.graphics.tsaplots import plot_acf
from scipy.stats import t

def compute_directional_accuracy(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    if len(y_true) < 2 or len(y_pred) < 2:
        return 0.0
    
    valid_mask = ~np.isnan(y_true) & ~np.isnan(y_pred)
    if valid_mask.sum() == 0:
        return 0.0

    y_true_clean = y_true[valid_mask]
    y_pred_clean = y_pred[valid_mask]
    
    if len(y_true_clean) < 2:
        return 0.0

    actual_direction = np.diff(y_true_clean)
    pred_direction = np.diff(y_pred_clean)
    
    actual_ups = np.where(actual_direction > 0, 1, 0)
    pred_ups = np.where(pred_direction > 0, 1, 0)
    
    matches = (actual_ups == pred_ups).sum()
    total = len(actual_ups)

    return float(matches / total * 100) if total > 0 else 0.0

def compute_mape(y_true: List[float], y_pred: List[float]) -> float:
    if len(y_true) == 0 or len(y_pred) == 0:
        raise ValueError("y_true and y_pred cannot be empty")
    
    y_true_arr = np.asarray(y_true, dtype=np.float64)
    y_pred_arr = np.asarray(y_pred, dtype=np.float64)
    
    min_len = min(len(y_true_arr), len(y_pred_arr))
    y_true_arr = y_true_arr[:min_len]
    y_pred_arr = y_pred_arr[:min_len]
    
    valid_mask = ~np.isnan(y_true_arr) & ~np.isnan(y_pred_arr) & (y_true_arr != 0)
    valid_true = y_true_arr[valid_mask]
    valid_pred = y_pred_arr[valid_mask]

    if len(valid_true) == 0:
        return float("nan")
    
    with np.errstate(divide='ignore', invalid='ignore'):
        abs_percent_errors = np.abs((valid_true - valid_pred) / valid_true)
        finite_errors = abs_percent_errors[np.isfinite(abs_percent_errors)]
        if len(finite_errors) == 0:
            return float("nan")
        return float(np.mean(finite_errors) * 100)

def compute_residual_plot(y_true: List[float], y_pred: List[float]) -> str:
    if len(y_true) == 0 or len(y_pred) == 0:
        raise ValueError("Cannot generate plot: Empty data")
    
    y_true_arr = np.asarray(y_true, dtype=np.float64)
    y_pred_arr = np.asarray(y_pred, dtype=np.float64)
    
    min_len = min(len(y_true_arr), len(y_pred_arr))
    y_true_arr = y_true_arr[:min_len]
    y_pred_arr = y_pred_arr[:min_len]

    valid_mask = ~np.isnan(y_true_arr) & ~np.isnan(y_pred_arr)
    if valid_mask.sum() == 0:
        raise ValueError("No valid data points after filtering")

    residuals = np.zeros(min_len)
    residuals[valid_mask] = y_true_arr[valid_mask] - y_pred_arr[valid_mask]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 4))
    ax1.scatter(y_pred_arr[valid_mask], residuals[valid_mask], alpha=0.5, color='royalblue')
    ax1.axhline(0, color='gray', linestyle='--', linewidth=1)
    ax1.set_title("Residuals vs. Predicted", fontsize=12)
    ax1.set_xlabel("Predicted Values", fontsize=10)
    ax1.set_ylabel("Residuals", fontsize=10)
    ax1.grid(True, linestyle='--', alpha=0.3)

    ax2.hist(residuals[valid_mask], bins='auto', alpha=0.7, color='royalblue')
    ax2.axvline(0, color='gray', linestyle='--', linewidth=1)
    ax2.set_title("Residual Distribution", fontsize=12)
    ax2.set_xlabel("Residual Value", fontsize=10)
    ax2.set_ylabel("Frequency", fontsize=10)
    ax2.grid(True, linestyle='--', alpha=0.3)

    buf = io.BytesIO()
    plt.tight_layout()
    plt.savefig(buf, format="png", bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    return base64.b64encode(buf.read()).decode("utf-8")

def compute_pit_histogram(y_true: List[float], y_pred: List[float]) -> str:
    try:
        y_true = np.asarray(y_true)
        y_pred = np.asarray(y_pred)
        if y_pred.std() == 0:
            return ""
        pit = (y_true - y_pred) / y_pred.std()
        fig, ax = plt.subplots(figsize=(6, 3))
        ax.hist(pit, bins=20, color="skyblue", edgecolor="black")
        ax.set_title("PIT Histogram")
        buf = io.BytesIO()
        plt.tight_layout()
        plt.savefig(buf, format="png")
        plt.close(fig)
        buf.seek(0)
        return base64.b64encode(buf.read()).decode("utf-8")
    except Exception:
        return ""

def categorize_mape(mape: float) -> str:
    if mape < 10:
        return "Excellent"
    elif mape < 20:
        return "Good"
    elif mape < 30:
        return "Acceptable"
    else:
        return "Poor"

def run_acf_ljungbox(residuals: np.ndarray) -> dict:
    results = {}
    try:
        lb_test = acorr_ljungbox(residuals, lags=[10], return_df=True)
        p_value = lb_test['lb_pvalue'].values[0]
        results["ljung_box_p_value"] = round(p_value, 4)
        results["residuals_independent"] = p_value > 0.05
    except Exception as e:
        results["ljung_box_error"] = str(e)
    return results

def run_forecast_validation(y_true: List[float], y_pred: List[float], 
                          cv_results: Optional[pd.DataFrame] = None) -> Dict[str, Any]:
    try:
        y_true = np.array([float(x) if x is not None else np.nan for x in y_true])
        y_pred = np.array([float(x) if x is not None else np.nan for x in y_pred])

        valid_mask = ~np.isnan(y_true) & ~np.isnan(y_pred)
        if not valid_mask.any():
            raise ValueError("No valid data points for validation")

        mape = compute_mape(y_true[valid_mask].tolist(), y_pred[valid_mask].tolist())
        accuracy = 100 - mape if not np.isnan(mape) else None  # ✅ added accuracy

        dir_acc = compute_directional_accuracy(y_true[valid_mask], y_pred[valid_mask])
        residuals = y_true[valid_mask] - y_pred[valid_mask]
        residual_plot = compute_residual_plot(y_true[valid_mask], y_pred[valid_mask])
        pit_plot = compute_pit_histogram(y_true[valid_mask].tolist(), y_pred[valid_mask].tolist())
        ljungbox = run_acf_ljungbox(residuals)

        summary = {
            "mape": round(mape, 2) if not np.isnan(mape) else None,
            "accuracy": round(accuracy, 2) if accuracy is not None else None,  # ✅ include in output
            "directional_accuracy": round(dir_acc, 2) if not np.isnan(dir_acc) else None,
            "residual_plot_base64": residual_plot,
            "pit_plot_base64": pit_plot,
            "ljung_box": ljungbox,
            "error_category": categorize_mape(mape),
            "summary": f"MAPE: {round(mape, 2)}%, Accuracy: {round(accuracy, 2)}%, Directional Accuracy: {round(dir_acc, 2)}%, Category: {categorize_mape(mape)}",
            "status": "success",
            "valid_points": int(valid_mask.sum())
        }
    except Exception as e:
        summary = {
            "error": str(e),
            "status": "failed"
        }

    return summary


def diebold_mariano_test(y_true: List[float], 
                         forecast1: List[float], 
                         forecast2: List[float], 
                         loss: str = "mse") -> Dict[str, Any]:
    try:
        y_true = np.asarray(y_true)
        forecast1 = np.asarray(forecast1)
        forecast2 = np.asarray(forecast2)
        min_len = min(len(y_true), len(forecast1), len(forecast2))
        y_true = y_true[:min_len]
        forecast1 = forecast1[:min_len]
        forecast2 = forecast2[:min_len]

        if loss == "mse":
            d = (y_true - forecast1) ** 2 - (y_true - forecast2) ** 2
        elif loss == "mae":
            d = np.abs(y_true - forecast1) - np.abs(y_true - forecast2)
        else:
            raise ValueError("Unsupported loss function")

        d_mean = np.mean(d)
        d_var = np.var(d, ddof=1)
        n = len(d)
        if d_var == 0:
            return {"message": "Zero variance in loss differential, cannot compute DM statistic"}

        dm_stat = d_mean / np.sqrt(d_var / n)
        p_value = 2 * t.sf(np.abs(dm_stat), df=n-1)

        return {
            "dm_statistic": round(dm_stat, 4),
            "p_value": round(p_value, 4),
            "better_model": (
                "Forecast 1" if dm_stat < 0 else "Forecast 2"
            ) if p_value < 0.05 else "No significant difference",
            "significant": p_value < 0.05
        }

    except Exception as e:
        return {"error": str(e)}

def holdout_validation(series: List[float], forecast: List[float], holdout_size: int = 7) -> Dict[str, Any]:
    try:
        if len(series) <= holdout_size or len(forecast) < holdout_size:
            raise ValueError("Not enough data for holdout validation.")

        actual = np.array(series[-holdout_size:])
        predicted = np.array(forecast[:holdout_size])

        mape = compute_mape(actual.tolist(), predicted.tolist())
        dir_acc = compute_directional_accuracy(actual, predicted)

        return {
            "holdout_mape": round(mape, 2),
            "holdout_directional_accuracy": round(dir_acc, 2),
            "category": categorize_mape(mape),
            "summary": f"Holdout MAPE: {round(mape, 2)}%, Directional Accuracy: {round(dir_acc, 2)}%"
        }

    except Exception as e:
        return {"error": str(e)}

def walk_forward_backtest(df: pd.DataFrame, model_func, target_col: str, test_size: int = 7) -> Tuple[List[float], List[float]]:
    predictions = []
    actuals = []
    for i in range(test_size):
        train = df.iloc[:-(test_size - i)]
        if len(train) == 0:
            continue
        test_value = df[target_col].iloc[-(test_size - i)]
        try:
            pred = model_func(train)
        except Exception:
            pred = None
        predictions.append(pred)
        actuals.append(test_value)
    return actuals, predictions


def summarize_backtest_results(actuals: List[float], predictions: List[float]) -> Dict[str, Any]:
    try:
        mape = compute_mape(actuals, predictions)
        dir_acc = compute_directional_accuracy(np.array(actuals), np.array(predictions))
        return {
            "mape": round(mape, 2) if not np.isnan(mape) else None,
            "directional_accuracy": round(dir_acc, 2) if not np.isnan(dir_acc) else None,
            "category": categorize_mape(mape),
            "summary": f"MAPE: {round(mape, 2)}%, Directional Accuracy: {round(dir_acc, 2)}%, Category: {categorize_mape(mape)}",
            "valid_points": len([p for p in predictions if p is not None])
        }
    except Exception as e:
        return {"error": str(e), "summary": "Backtest summarization failed"}
