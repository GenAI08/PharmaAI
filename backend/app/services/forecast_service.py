import pandas as pd
import numpy as np
from datetime import datetime
from app.db.database import SessionLocal
from app.db.models import ForecastResult
from app.core.logger import logger
import json

from statsmodels.tsa.arima.model import ARIMA
from xgboost import XGBRegressor
from prophet import Prophet
from keras.models import Sequential
from keras.layers import LSTM, Dense
from sklearn.preprocessing import MinMaxScaler

# ✅ Import enhanced validation
from app.services.forecast_validation import run_forecast_validation


def load_data(target: str):
    df = pd.read_csv("data/cleaned_forecast_data.csv", parse_dates=["date"])
    if target not in df.columns:
        raise ValueError(f"Target column '{target}' not found in CSV.")
    df["date"] = pd.to_datetime(df["date"]).dt.normalize()
    df = df.sort_values("date")
    return df[["date", target]].dropna()


def create_lstm_data(series, time_steps=5):
    X, y = [], []
    for i in range(len(series) - time_steps):
        X.append(series[i:i + time_steps])
        y.append(series[i + time_steps])
    return np.array(X), np.array(y)


def run_forecast(model_name: str, date_range: list, target: str):
    try:
        df = load_data(target)
    except Exception as e:
        return {"error": str(e)}

    df = df.set_index("date").dropna()

    test_size = 7
    if len(df) < test_size + 10:
        return {"error": "Insufficient data to run forecast (need at least 17 rows)."}

    forecast_values = []
    test = df.iloc[-test_size:]
    train = df.iloc[:-test_size]
    forecast_dates = test.index

    try:
        if model_name.lower() == "arima":
            model = ARIMA(train[target], order=(5, 1, 0))
            model_fit = model.fit()
            forecast_values = model_fit.forecast(steps=test_size).tolist()

        elif model_name.lower() == "xgboost":
            df_feat = df.copy()
            df_feat["dayofweek"] = df_feat.index.dayofweek
            df_feat["month"] = df_feat.index.month
            df_feat["day"] = df_feat.index.day

            X = df_feat.drop(columns=[target])
            y = df_feat[target]
            X_train = X[X.index < forecast_dates[0]]
            X_test = X[X.index.isin(forecast_dates)]
            y_train = y[y.index < forecast_dates[0]]

            model = XGBRegressor(n_estimators=100)
            model.fit(X_train, y_train)
            forecast_values = model.predict(X_test).tolist()

        elif model_name.lower() == "prophet":
            prophet_df = df.reset_index().rename(columns={"date": "ds", target: "y"})
            train_df = prophet_df.iloc[:-test_size]
            test_df = prophet_df.iloc[-test_size:]

            model = Prophet()
            model.fit(train_df)
            forecast = model.predict(test_df[["ds"]])
            forecast_values = forecast["yhat"].values[:test_size].tolist()
            test = test_df.set_index("ds")
            forecast_dates = test.index

        elif model_name.lower() == "lstm":
            scaler = MinMaxScaler()
            scaled = scaler.fit_transform(df[[target]])
            time_steps = 5

            X_lstm, y_lstm = create_lstm_data(scaled.flatten(), time_steps)
            X_lstm = X_lstm.reshape((X_lstm.shape[0], time_steps, 1))

            X_train = X_lstm[:-test_size]
            y_train = y_lstm[:-test_size]
            X_test = X_lstm[-test_size:]

            model = Sequential()
            model.add(LSTM(50, activation='relu', input_shape=(time_steps, 1)))
            model.add(Dense(1))
            model.compile(optimizer='adam', loss='mse')
            model.fit(X_train, y_train, epochs=10, verbose=0)

            forecast = model.predict(X_test)
            forecast_values = scaler.inverse_transform(forecast).flatten().tolist()

        else:
            return {"error": f"Unsupported model: {model_name}"}
    except Exception as e:
        return {"error": f"Forecasting error: {str(e)}"}

    # Clean forecast result
    forecast_output = {
        str(date.date()): float(val) if not np.isnan(val) else None
        for date, val in zip(forecast_dates, forecast_values)
    }

    actual_values = test[target].values.tolist()
    forecast_values = [val for val in forecast_values if val is not None]

    # ✅ VALIDATION block using enhanced logic
    try:
        validation_result = run_forecast_validation(actual_values, forecast_values)

        accuracy_metrics = {
            "MAPE": validation_result.get("mape"),
            "Directional_Accuracy": validation_result.get("directional_accuracy"),
            "Residual_Plot": validation_result.get("residual_plot_base64"),
            "PIT_Plot": validation_result.get("pit_plot_base64"),
            "Ljung_Box": validation_result.get("ljung_box"),
            "Error_Category": validation_result.get("error_category"),
            "Summary": validation_result.get("summary"),
            "Valid_Points": validation_result.get("valid_points")
        }
    except Exception as e:
        accuracy_metrics = {"error": f"Validation failed: {str(e)}"}

    # Save forecast result to DB
    try:
        db = SessionLocal()
        db_record = ForecastResult(
            model_name=model_name,
            forecast_json=json.dumps(forecast_output),
            accuracy=accuracy_metrics.get("MAPE"),
            target_column=target,
            created_at=datetime.now()
        )
        db.add(db_record)
        db.commit()
        db.close()
    except Exception as e:
        logger.error(f"DB save error: {str(e)}")

    # Dynamic explanation string
    explanation = (
        f"{model_name.upper()} forecast for '{target}' from {forecast_dates[0].date()} to {forecast_dates[-1].date()}. "
    )
    if accuracy_metrics.get("MAPE") is not None:
        explanation += (
            f"Performance: MAPE = {accuracy_metrics['MAPE']:.2f}%, "
            f"Directional Accuracy = {accuracy_metrics['Directional_Accuracy']:.2f}%, "
            f"Error Category = {accuracy_metrics['Error_Category']}."
        )
    elif "warning" in accuracy_metrics:
        explanation += f"Validation Warning: {accuracy_metrics['warning']}"
    elif "error" in accuracy_metrics:
        explanation += f"Validation Error: {accuracy_metrics['error']}"

    return {
        "forecast": forecast_output,
        "metrics": accuracy_metrics,
        "model_used": model_name,
        "target_column": target,
        "test_dates": [str(d.date()) for d in forecast_dates],
        "model_explanation": explanation
    }
