import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from xgboost import XGBRegressor
from statsmodels.tsa.arima.model import ARIMA
from prophet import Prophet
from app.core.rl_agent import DQNAgent
from app.services.pharma_validation import validate_pharma_forecast
from app.services.forecast_validation import walk_forward_backtest, summarize_backtest_results
import base64
import io
import matplotlib.pyplot as plt


class ForecastAgent:
    def __init__(self, df: pd.DataFrame, forecast_target: str, model_type: str, start_date: str = ""):
        self.rl_agent = DQNAgent(state_size=3, action_size=3)
        self.df = df.copy()
        self.forecast_target = forecast_target
        self.model_type = model_type
        self.start_date = datetime.strptime(start_date, "%Y-%m-%d").date() if start_date else datetime.utcnow().date() + timedelta(days=1)

        if self.forecast_target in self.df.columns:
            self.df[self.forecast_target] = pd.to_numeric(self.df[self.forecast_target], errors="coerce")

    def run(self):
        if self.model_type == "XGBoost":
            return self._run_xgboost()
        elif self.model_type == "Prophet":
            return self._run_prophet()
        elif self.model_type == "ARIMA":
            return self._run_arima()
        elif self.model_type == "AgenticAI":
            return self._run_agentic()
        else:
            raise ValueError(f"Unsupported model_type: {self.model_type}")

    def _run_xgboost(self):
        df = self.df.dropna(subset=[self.forecast_target])
        X = df.drop(columns=[self.forecast_target], errors='ignore').select_dtypes(include=[np.number])
        y = df[self.forecast_target]

        if X.empty or len(X) < 10:
            raise ValueError("Insufficient features or rows for XGBoost")

        model = XGBRegressor(n_estimators=50)
        model.fit(X, y)

        last_row = X.tail(1).values
        X_future = np.tile(last_row, (7, 1)) + np.random.normal(0, 0.1, (7, X.shape[1]))
        predictions = model.predict(X_future)

        y_pred_val = model.predict(X)
        pharma_report = validate_pharma_forecast(y.tolist(), y_pred_val.tolist())

        return self._format_forecast(predictions, pharma_report)

    def _run_arima(self):
        df = self.df.copy()
        date_col = None

        for col in df.columns:
            if pd.api.types.is_datetime64_any_dtype(df[col]):
                date_col = col
                break
        if not date_col:
            for col in df.columns:
                if 'date' in col.lower():
                    try:
                        df[col] = pd.to_datetime(df[col])
                        date_col = col
                        break
                    except:
                        continue
        if not date_col:
            raise ValueError("No valid date column found for ARIMA model.")

        df = df[[date_col, self.forecast_target]].dropna().drop_duplicates(subset=[date_col]).sort_values(date_col)
        series = df.set_index(date_col)[self.forecast_target].asfreq('D').ffill().dropna()

        if len(series) < 20:
            raise ValueError("Not enough data for ARIMA after resampling.")

        train = series[:-7]
        test = series[-7:]

        model = ARIMA(train, order=(2, 1, 2))
        model_fit = model.fit()
        predictions = model_fit.forecast(steps=7)

        y_pred_val = model_fit.predict(start=train.index[0], end=train.index[-1])
        pharma_report = validate_pharma_forecast(train.values.tolist(), y_pred_val.tolist())

        forecast_output = {
            (series.index[-1] + timedelta(days=i+1)).strftime("%Y-%m-%d"): float(p)
            for i, p in enumerate(predictions)
        }

        return self._format_forecast(forecast_output, pharma_report, is_direct=True)

    def _run_prophet(self):
        df = self.df.copy()
        date_col = None

        for col in df.columns:
            if pd.api.types.is_datetime64_any_dtype(df[col]):
                date_col = col
                break
        if not date_col:
            for col in df.columns:
                if 'date' in col.lower():
                    try:
                        df[col] = pd.to_datetime(df[col])
                        date_col = col
                        break
                    except:
                        continue
        if not date_col:
            df['date'] = pd.date_range(end=pd.Timestamp(self.start_date) - pd.Timedelta(days=1), periods=len(df), freq='D')
            date_col = 'date'

        prophet_df = pd.DataFrame({
            'ds': pd.to_datetime(df[date_col]),
            'y': pd.to_numeric(df[self.forecast_target], errors='coerce')
        }).dropna().drop_duplicates(subset=["ds"]).sort_values("ds").reset_index(drop=True)

        if len(prophet_df) < 10:
            raise ValueError("Insufficient data points for Prophet")

        model = Prophet(daily_seasonality=False, weekly_seasonality=True, yearly_seasonality=False)
        model.fit(prophet_df)

        future_dates = pd.DataFrame({'ds': pd.date_range(start=self.start_date, periods=7, freq='D')})
        forecast = model.predict(future_dates)

        forecast_output = {
            row["ds"].strftime("%Y-%m-%d"): float(row["yhat"])
            for _, row in forecast.iterrows() if not np.isnan(row["yhat"])
        }

        y_true = prophet_df['y'].values
        y_pred = model.predict(prophet_df[['ds']])['yhat'].values
        pharma_report = validate_pharma_forecast(y_true, y_pred)

        # Plotting
        plt.figure(figsize=(10, 6))
        plt.plot(prophet_df['ds'], y_true, label='Actual', color='blue', alpha=0.5)
        plt.plot(forecast['ds'], forecast['yhat'], label='Forecast', color='red')
        plt.fill_between(forecast['ds'], forecast['yhat_lower'], forecast['yhat_upper'], color='red', alpha=0.1)
        plt.legend()
        plt.grid(True)
        buf = io.BytesIO()
        plt.savefig(buf, format='png')
        plt.close()
        plot_base64 = base64.b64encode(buf.getvalue()).decode()
        pharma_report["forecast_plot"] = plot_base64

        return self._format_forecast(forecast_output, pharma_report, is_direct=True)

    def _run_agentic(self):
        df_numeric = self.df.select_dtypes(include=[np.number])
        if self.forecast_target not in df_numeric.columns:
            raise ValueError(f"Target '{self.forecast_target}' not found.")

        series = df_numeric[self.forecast_target].dropna()
        if len(series) < 20:
            raise ValueError("Insufficient data for Agentic model selection")

        state = np.array([
            series.mean(),
            series.std(),
            series[-5:].mean() - series[-10:-5].mean()
        ]).reshape(1, -1)

        model_mapping = {0: "ARIMA", 1: "XGBoost", 2: "Prophet"}
        selected_model = model_mapping[self.rl_agent.act(state)]
        self.model_type = selected_model
        return self.run()

    def _format_forecast(self, predictions, pharma_report=None, is_direct=False):
        if not is_direct:
            forecast_output = {
                str(self.start_date + timedelta(days=i)): round(float(pred), 3)
                for i, pred in enumerate(predictions)
            }
        else:
            forecast_output = predictions

        if pharma_report is None:
            pharma_report = {
                "accuracy_metrics": {},
                "residual_analysis": {},
                "prediction_intervals": {},
                "industry_standard": {},
                "summary": "Validation not available for this model.",
                "forecast_plot": None
            }

        # Extract individual metrics
        mape = pharma_report["accuracy_metrics"].get("MAPE")
        directional_accuracy = pharma_report["accuracy_metrics"].get("Directional_Accuracy")

        if mape is not None:
            mape = round(float(mape), 2)
            accuracy = round(100 - mape, 2)
        else:
            mape = accuracy = None

        if directional_accuracy is not None:
            directional_accuracy = round(float(directional_accuracy), 2)

        return {
            "forecast": forecast_output,
            "model_used": self.model_type,
            "target_column": self.forecast_target,
            "forecast_plot": pharma_report.get("forecast_plot"),
            "validation_metrics": pharma_report["accuracy_metrics"],
            "residual_analysis": pharma_report["residual_analysis"],
            "prediction_intervals": pharma_report["prediction_intervals"],
            "industry_standard": pharma_report["industry_standard"],
            "summary": pharma_report["summary"],
            "mape": mape,
            "accuracy": accuracy,
            "directional_accuracy": directional_accuracy
        }
