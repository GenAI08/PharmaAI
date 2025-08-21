import numpy as np
from scipy import stats
from statsmodels.stats.diagnostic import acorr_ljungbox
from typing import List, Dict, Any, Tuple, Callable
import matplotlib.pyplot as plt
import io
import base64


def compute_mape(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    mask = y_true != 0
    if not np.any(mask): return 100.0
    return np.mean(np.abs((y_true[mask] - y_pred[mask]) / y_true[mask])) * 100


def compute_rmse(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    return np.sqrt(np.mean((y_true - y_pred) ** 2))


def compute_mae(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    return np.mean(np.abs(y_true - y_pred))


def compute_directional_accuracy(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    if len(y_true) < 2 or len(y_pred) < 2: return 0.0
    return float(np.mean(np.sign(np.diff(y_true)) == np.sign(np.diff(y_pred))) * 100)


def perform_residual_analysis(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, Any]:
    residuals = y_true - y_pred
    mean_residual = np.mean(residuals)
    std_residual = np.std(residuals)

    try:
        _, normality_pvalue = stats.normaltest(residuals)
    except Exception:
        normality_pvalue = np.nan

    try:
        max_lag = min(10, len(residuals) - 1)
        autocorr_pvalue = acorr_ljungbox(residuals, lags=[max_lag], return_df=True)['lb_pvalue'].values[0] if max_lag >= 1 else np.nan
    except Exception:
        autocorr_pvalue = np.nan

    try:
        hetero_corr = np.corrcoef(np.abs(residuals), y_pred)[0, 1]
    except Exception:
        hetero_corr = np.nan

    return {
        "mean_residual": float(mean_residual),
        "std_residual": float(std_residual),
        "normality_pvalue": float(normality_pvalue) if not np.isnan(normality_pvalue) else 0.0,
        "autocorr_pvalue": float(autocorr_pvalue) if not np.isnan(autocorr_pvalue) else 0.0,
        "heteroskedasticity_indicator": float(hetero_corr) if not np.isnan(hetero_corr) else 0.0,
    }

def compute_tolerance_accuracy(y_true: np.ndarray, y_pred: np.ndarray, tolerance: float = 0.1) -> float:
    mask = y_true != 0
    if not np.any(mask):
        return 0.0
    relative_error = np.abs((y_true[mask] - y_pred[mask]) / y_true[mask])
    return max(0.0, np.mean(relative_error <= tolerance) * 100)  # ✅ clamp to non-negative


def compute_prediction_intervals(y_pred: np.ndarray, residuals: np.ndarray, confidence: float = 0.9) -> Tuple[np.ndarray, np.ndarray]:
    z_score = stats.norm.ppf((1 + confidence) / 2)
    std_residuals = np.std(residuals)
    lower_bound = y_pred - z_score * std_residuals
    upper_bound = y_pred + z_score * std_residuals
    return lower_bound, upper_bound


def compute_pit_values(y_true: np.ndarray, y_pred: np.ndarray) -> np.ndarray:
    residuals = y_true - y_pred
    std = np.std(residuals)
    if std == 0: return np.full_like(residuals, 0.5)
    z_scores = residuals / std
    return stats.norm.cdf(z_scores)


def plot_pit_histogram(pit_values: np.ndarray, bins: int = 10) -> str:
    plt.figure(figsize=(6, 4))
    plt.hist(pit_values, bins=bins, range=(0, 1), edgecolor='black', alpha=0.7)
    plt.title("PIT Histogram")
    plt.xlabel("PIT Value"); plt.ylabel("Frequency"); plt.grid(True)
    buf = io.BytesIO()
    plt.savefig(buf, format='png')
    plt.close()
    return base64.b64encode(buf.getvalue()).decode('utf-8')


def determine_accuracy_category(mape: float) -> str:
    if mape <= 10:
        return "Excellent"
    elif mape <= 15:
        return "Good"
    elif mape <= 25:
        return "Fair"
    else:
        return "Poor"


def validate_pharma_forecast(y_true: List[float], y_pred: List[float]) -> Dict[str, Any]:
    try:
        y_true = np.array(y_true, dtype=float)
        y_pred = np.array(y_pred, dtype=float)

        mask = ~(np.isnan(y_true) | np.isnan(y_pred))
        y_true, y_pred = y_true[mask], y_pred[mask]

        if len(y_true) == 0 or len(y_pred) == 0:
            raise ValueError("No valid data points after removing NaN values")

        mape = compute_mape(y_true, y_pred)
        rmse = compute_rmse(y_true, y_pred)
        mae = compute_mae(y_true, y_pred)
        dir_accuracy = compute_directional_accuracy(y_true, y_pred)
        accuracy = compute_tolerance_accuracy(y_true, y_pred, tolerance=0.1)  # ✅ New real accuracy

        category = determine_accuracy_category(mape)

        residual_stats = perform_residual_analysis(y_true, y_pred)
        lower_bound, upper_bound = compute_prediction_intervals(y_pred, y_true - y_pred)
        pit_values = compute_pit_values(y_true, y_pred)
        pit_plot = plot_pit_histogram(pit_values)

        meets_standard = mape <= 15.0
        summary_text = (
            f"MAPE: {mape:.2f}%, "
            f"Accuracy (±10%): {accuracy:.2f}%, "
            f"Directional Accuracy: {dir_accuracy:.2f}%, "
            f"Category: {category}"
        )

        return {
            "accuracy_metrics": {
                "accuracy": float(accuracy),
                "mape": float(mape),
                "rmse": float(rmse),
                "mae": float(mae),
                "directional_accuracy": float(dir_accuracy),
                "category": category
            },
            "residual_analysis": residual_stats,
            "prediction_intervals": {
                "lower_bound": lower_bound.tolist(),
                "upper_bound": upper_bound.tolist(),
                "confidence_level": 0.9
            },
            "industry_standard": {
                "meets_standard": meets_standard,
                "standard_threshold": 15.0,
                "standard_metric": "MAPE"
            },
            "pit_histogram": {
                "pit_values": pit_values.tolist(),
                "pit_plot_base64": pit_plot
            },
            "summary": summary_text
        }

    except Exception as e:
        return {
            "accuracy_metrics": {
                "accuracy": 0.0,
                "mape": 0.0,
                "rmse": 0.0,
                "mae": 0.0,
                "directional_accuracy": 0.0,
                "category": "Error"
            },
            "residual_analysis": {},
            "prediction_intervals": {"lower_bound": [], "upper_bound": [], "confidence_level": 0.9},
            "industry_standard": {"meets_standard": False, "standard_threshold": 15.0, "standard_metric": "MAPE"},
            "pit_histogram": {"pit_values": [], "pit_plot_base64": ""},
            "summary": f"Validation failed: {str(e)}"
        }


# ------------------------ NEW VALIDATION UTILITIES ------------------------

def walk_forward_backtest(y_series: List[float], model_func: Callable[[List[float]], List[float]], initial_train_size: int, forecast_horizon: int) -> List[Dict[str, Any]]:
    results = []
    total_points = len(y_series)

    for start in range(initial_train_size, total_points - forecast_horizon + 1):
        train = y_series[:start]
        test = y_series[start:start + forecast_horizon]

        try:
            forecast = model_func(train)
            forecast = forecast[:len(test)]
            result = validate_pharma_forecast(test, forecast)
            result['backtest_window'] = {'train_end': start - 1, 'test_start': start, 'test_end': start + len(test) - 1}
            results.append(result)
        except Exception as e:
            results.append({"error": str(e), "backtest_window": {'train_end': start - 1, 'test_start': start, 'test_end': start + forecast_horizon - 1}})

    return results


def validate_forecast_by_group(data: Dict[str, Tuple[List[float], List[float]]]) -> Dict[str, Any]:
    group_results = {}
    for group, (actuals, forecasts) in data.items():
        group_results[group] = validate_pharma_forecast(actuals, forecasts)
    return group_results


def summarize_backtest_results(backtest_results: List[Dict[str, Any]]) -> Dict[str, float]:
    mape_values = [r['accuracy_metrics']['mape'] for r in backtest_results if 'accuracy_metrics' in r and 'mape' in r['accuracy_metrics']]
    dir_acc_values = [r['accuracy_metrics']['directional_accuracy'] for r in backtest_results if 'accuracy_metrics' in r and 'directional_accuracy' in r['accuracy_metrics']]
    
    return {
        "avg_mape": np.mean(mape_values) if mape_values else 0.0,
        "avg_directional_accuracy": np.mean(dir_acc_values) if dir_acc_values else 0.0,
        "num_backtests": len(mape_values)
    }
