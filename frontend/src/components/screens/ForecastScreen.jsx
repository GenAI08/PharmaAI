import { useState } from "react";

const modelOptions = ["XGBoost", "ARIMA", "Prophet", "AgenticAI"];
const targetOptions = [
  "Drug Demand",
  "Sales Volume",
  "Prescription Rate",
  "Inventory Requirement",
  "Patient Visits",
  "Production Forecast",
  "Regional Sales",
];

export default function ForecastScreen() {
  const [target, setTarget] = useState("Drug Demand");
  const [model, setModel] = useState("XGBoost");
  const [date, setDate] = useState("2025-07-13");
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuto, setIsAuto] = useState(false);

  const handleRun = async () => {
    if (!target || !date || (!file && !isAuto)) {
      setError("Please provide all fields. Upload a CSV or enable Autonomous Mode.");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const formData = new FormData();
      if (file) formData.append("file", file);
      formData.append("forecast_target", target);
      formData.append("date_range", date);
      formData.append("model_type", isAuto ? "AgenticAI" : model);

      const endpoint = isAuto
        ? "http://localhost:8000/api/forecast/run/auto"
        : "http://localhost:8000/api/forecast/run";

      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });

      const res = await response.json();
      if (!response.ok) throw new Error(res.detail || "Forecast failed");
      setResult(res);
    } catch (err) {
      console.error("Forecast API Error:", err);
      setError(err.message || "Failed to run forecast. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full text-gray-700">
      <header className="space-y-2 mb-6">
        <h1 className="screen-heading text-black">📊 Forecast Analysis</h1>
        <p className="text-base text-gray-600">
          Use intelligent models to predict future outcomes accurately and dynamically.
        </p>
        <span className="inline-block text-sm text-gray-700 border border-gray-300 px-4 py-1 rounded-xl shadow-sm">
          Real-time AI Forecast Engine
        </span>
      </header>

      <section className="bg-white rounded-2xl shadow-md p-6 md:p-8 space-y-6">
        <h2 className="text-2xl font-semibold text-gray-800">⚙️ Forecast Parameters</h2>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <label className="block font-medium text-gray-700">Forecast Target *</label>
            <input
              list="forecast-options"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full h-12 px-4 border border-gray-300 rounded-xl"
              placeholder="Search or type..."
            />
            <datalist id="forecast-options">
              {targetOptions.map((opt) => <option key={opt} value={opt} />)}
            </datalist>
          </div>

          <div className="space-y-2">
            <label className="block font-medium text-gray-700">Prediction Model</label>
            <div className="flex flex-wrap gap-2">
              {modelOptions.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setModel(opt)}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium transition ${
                    model === opt ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-700 border-gray-300 hover:bg-blue-50"
                  }`}
                  disabled={isAuto}
                >
                  {opt}
                </button>
              ))}
            </div>
            {isAuto && (
              <p className="text-xs text-gray-400 italic mt-1">
                Agent will select model automatically.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label className="block font-medium text-gray-700">Forecast Date *</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-12 px-4 border border-gray-300 rounded-xl"
            />
          </div>
        </div>

        <div className="pt-2">
          <label className="block font-medium text-gray-700 mb-1">Autonomous Mode</label>
          <div className="flex items-center space-x-3">
            <input
              type="checkbox"
              checked={isAuto}
              onChange={(e) => setIsAuto(e.target.checked)}
              className="h-5 w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-600">Let AgenticAI pick the best model and use internal data if needed</span>
          </div>
        </div>

        <div>
          <label className="block font-medium text-gray-700 mb-2">Upload CSV File</label>
          <input
            type="file"
            accept=".csv"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:border file:border-gray-300 file:rounded-xl file:text-sm file:font-semibold file:bg-white hover:file:bg-gray-50"
          />
          {isAuto && !file && (
            <p className="text-xs text-gray-500 italic mt-1">No file selected. Agent will use internal default dataset.</p>
          )}
        </div>

        <div className="pt-4">
          <button
            onClick={handleRun}
            disabled={isLoading}
            className={`w-full md:w-auto px-8 py-3 rounded-xl font-semibold text-white ${
              isLoading ? "bg-blue-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"
            } transition`}
          >
            {isLoading ? "Processing..." : "🚀 Run Forecast"}
          </button>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg mt-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}
      </section>

      {result && (
        <section className="bg-white rounded-2xl shadow-md p-6 md:p-8 space-y-6 mt-10">
          <h2 className="text-2xl font-semibold text-gray-800">✅ Forecast Results</h2>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            <InfoCard label="Model Requested" value={result?.model_requested || model} />
            <InfoCard label="Model Used" value={result?.model_used || result?.model || "N/A"} highlight />
            <InfoCard label="Forecast Target" value={result?.forecast_target || result?.target_column || "N/A"} />
            <InfoCard label="Start Date" value={result?.start_date || "N/A"} />
            <InfoCard label="Accuracy" value={result?.validation?.accuracy ? `${result.validation.accuracy}%` : "N/A"} />
            <InfoCard label="MAPE" value={result?.validation?.mape ? `${result.validation.mape}%` : "N/A"} />
            <InfoCard label="Directional Accuracy" value={result?.validation?.directional_accuracy ? `${result.validation.directional_accuracy}%` : "N/A"} />
            <InfoCard label="Target Column" value={result?.target_column || "N/A"} />
            <InfoCard label="Features Used" value={result?.features_used?.join(", ") || "N/A"} small />
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">📅 Daily Forecast</h3>
            <div className="overflow-x-auto border border-gray-200 rounded-lg max-h-96 overflow-y-auto">
              <table className="min-w-full text-sm text-gray-700">
                <thead className="bg-gray-100 text-left">
                  <tr>
                    <th className="px-4 py-2">Date</th>
                    <th className="px-4 py-2">Forecast Value</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.isArray(result?.forecast)
                    ? result.forecast.map((entry, idx) => (
                        <tr key={idx} className="border-t border-gray-100 hover:bg-gray-50">
                          <td className="px-4 py-2 font-medium">{entry.ds}</td>
                          <td className="px-4 py-2">{parseFloat(entry.yhat).toFixed(3)}</td>
                        </tr>
                      ))
                    : Object.entries(result?.forecast || {}).map(([date, value]) => (
                        <tr key={date} className="border-t border-gray-100 hover:bg-gray-50">
                          <td className="px-4 py-2 font-medium">{date}</td>
                          <td className="px-4 py-2">{(value).toFixed(3)}</td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          </div>

          {result.explanation && (
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="text-sm font-medium text-blue-800 mb-2">🧠 Model Explanation</h3>
              <p className="text-sm text-blue-700">{result.explanation}</p>
            </div>
          )}

          {result.validation && (
            <div className="space-y-4 mt-6">
              {result.validation.summary ? (
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <h3 className="text-sm font-medium text-green-800 mb-2">📈 Forecast Validation Summary</h3>
                  <p className="text-sm text-green-700">{result.validation.summary}</p>
                </div>
              ) : (
                <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                  <h3 className="text-sm font-medium text-yellow-800 mb-1">⚠️ Validation Skipped</h3>
                  <p className="text-sm text-yellow-700">
                    {result.validation.reason || result.validation.error || "No validation info provided."}
                  </p>
                </div>
              )}

              {result.validation.residual_plot_base64 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-800 mb-2">🧪 Residual Plot</h3>
                  <img
                    src={`data:image/png;base64,${result.validation.residual_plot_base64}`}
                    alt="Residual Plot"
                    className="w-full max-w-2xl border rounded-md shadow"
                  />
                </div>
              )}
            </div>
          )}

          {result?.validation?.pit_plot_base64 && (
            <div>
              <h3 className="text-sm font-medium text-gray-800 mb-2">📊 PIT Histogram</h3>
              <img
                src={`data:image/png;base64,${result.validation.pit_plot_base64}`}
                alt="PIT Histogram"
                className="w-full max-w-2xl border rounded-md shadow"
              />
            </div>
          )}

          {result?.validation?.ljung_box && (
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <h3 className="text-sm font-medium text-purple-800 mb-2">🔁 Ljung-Box Test</h3>
              <p className="text-sm text-purple-700 mb-1">
                <strong>p-value:</strong>{" "}
                <span className="inline-block bg-white text-purple-800 text-xs font-mono px-2 py-1 rounded border border-purple-300">
                  {result.validation.ljung_box.ljung_box_p_value}
                </span>
              </p>
              <p className="text-sm text-purple-700">
                Residuals are {result.validation.ljung_box.residuals_independent ? "likely independent ✅" : "autocorrelated ⚠️"}.
              </p>
            </div>
          )}

          {result?.validation?.error_category && (
            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
              <h3 className="text-sm font-medium text-orange-800 mb-2">📦 Error Category</h3>
              <p className="text-sm text-orange-700">
                Forecast Accuracy Rating:{" "}
                <span className="inline-block bg-white text-orange-900 px-2 py-1 rounded border border-orange-300 font-semibold">
                  {result.validation.error_category}
                </span>
              </p>
            </div>
          )}

          <details className="group mt-4">
            <summary className="cursor-pointer text-sm text-gray-700 hover:text-blue-600">View Raw JSON</summary>
            <div className="mt-2 p-4 bg-gray-50 rounded-lg overflow-auto max-h-96">
              <pre className="text-xs text-gray-800">{JSON.stringify(result, null, 2)}</pre>
            </div>
          </details>
        </section>
      )}
    </div>
  );
}

function InfoCard({ label, value, small = false, highlight = false }) {
  return (
    <div className={`bg-gray-50 p-4 rounded-lg ${highlight ? "border border-blue-600 shadow" : ""}`}>
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`mt-1 font-medium break-words ${small ? "text-xs text-gray-700" : "text-base text-gray-900"}`}>
        {highlight ? (
          <span className="inline-block bg-blue-600 text-white text-xs px-2 py-1 rounded-full">{value}</span>
        ) : (
          value
        )}
      </p>
    </div>
  );
}
