# Forecasting models (XGBoost, LSTM, etc.)
import pandas as pd
import xgboost as xgb
from statsmodels.tsa.arima.model import ARIMA
from prophet import Prophet

def run_xgboost_forecast(df: pd.DataFrame, target_col: str):
    X = df.drop(columns=[target_col])
    y = df[target_col]
    model = xgb.XGBRegressor()
    model.fit(X, y)
    predictions = model.predict(X)
    return list(predictions)

def run_arima_forecast(series: pd.Series):
    model = ARIMA(series, order=(5, 1, 0))
    model_fit = model.fit()
    forecast = model_fit.forecast(steps=10)
    return forecast.tolist()

def run_prophet_forecast(df: pd.DataFrame):
    model = Prophet()
    model.fit(df)
    future = model.make_future_dataframe(periods=10)
    forecast = model.predict(future)
    return forecast[['ds', 'yhat']].tail(10).to_dict(orient="records")
