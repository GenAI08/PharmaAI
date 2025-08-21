import { apiPost } from "./api";

export const runForecast = async (
  forecast_target,
  model_type,
  date_range
) => {
  return await apiPost("/forecast/run", {
    forecast_target,
    model_type,
    date_range
  });
};

console.log("Calling backend...");
const res = await runForecast("Drug Demand", "XGBoost", "2025-07-13");
console.log("Forecast result:", res);
// ✅ Call backend API




