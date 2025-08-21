import { useEffect, useState } from "react";
import {
  FiCheckCircle,
  FiFileText,
  FiTarget,
  FiActivity,
  FiAlertCircle,
  FiBarChart,
} from "react-icons/fi";

export default function GovernanceLogs() {
  const [forecasts, setForecasts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");

  const fetchForecasts = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("http://localhost:8000/api/dashboard/history");
      const data = await res.json();

      if (Array.isArray(data)) {
        setForecasts(data);
      } else {
        setError("Invalid response from backend.");
        setForecasts([]);
      }
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Failed to fetch forecast history.");
    } finally {
      setLoading(false);
    }
  };

  const approveForecast = async (id) => {
    try {
      const res = await fetch(`http://localhost:8000/api/compliance/approve/${id}`, {
        method: "POST",
      });
      const data = await res.json();

      if (data.status === "Approved") {
        setStatusMessage(`✅ Forecast #${id} approved`);
        fetchForecasts(); // Refresh
      } else {
        setStatusMessage(`⚠️ Approval failed for forecast #${id}`);
      }
    } catch (error) {
      console.error("Approval error:", error);
      setStatusMessage(`❌ Approval error for forecast #${id}`);
    }
  };

  useEffect(() => {
    fetchForecasts();
  }, []);

  return (
    <div className="w-full text-gray-700">
      <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-6 text-black">
        📋 Governance & Compliance Logs
      </h1>

      {loading && <p className="text-base text-gray-600">Loading forecast history...</p>}
      {error && <p className="text-base text-red-600 font-semibold mb-4">{error}</p>}
      {statusMessage && (
        <p className="text-base text-green-600 font-semibold mb-4">{statusMessage}</p>
      )}

      {!loading && forecasts.length === 0 && !error && (
        <p className="text-gray-500">No forecast history available.</p>
      )}

      <div className="overflow-y-auto pr-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {forecasts.map((f) => (
            <div
              key={f.id}
              className="w-full bg-white border border-gray-200 rounded-xl p-6 shadow-md hover:shadow-lg transition-all"
            >
              <div className="flex items-center gap-3 mb-3">
                <FiActivity className="text-blue-600 text-xl" />
                <p className="text-lg font-semibold text-gray-800">
                  Forecast #{f.id}
                </p>
              </div>

              <p className="text-sm text-gray-700 mb-1 flex items-center gap-2">
                <FiTarget className="text-blue-400" />
                <strong className="text-gray-900">{f.model_name}</strong> →{" "}
                <code className="text-gray-700">{f.forecast_target}</code>
              </p>

              <p className="text-sm text-gray-700 mb-1 flex items-center gap-2">
                <FiCheckCircle className="text-green-500" />
                Accuracy: <strong>{f.accuracy}</strong>
              </p>

              <p className="text-sm text-gray-700 mb-1 flex items-center gap-2">
                <FiFileText className="text-gray-400" />
                File: <code className="text-gray-600">{f.filename}</code>
              </p>

              {f.error_category && (
                <p className="text-sm text-gray-700 mb-1 flex items-center gap-2">
                  <FiAlertCircle className="text-yellow-500" />
                  Error Category: <strong>{f.error_category}</strong>
                </p>
              )}

              {typeof f.ljung_box_p_value === "number" && (
                <p className="text-sm text-gray-700 mb-1 flex items-center gap-2">
                  <FiBarChart className="text-indigo-500" />
                  Ljung-Box p-value:{" "}
                  <code>{f.ljung_box_p_value.toFixed(4)}</code>
                </p>
              )}

              {f.residuals_independent !== undefined && (
                <p className="text-sm text-gray-700 mb-1 flex items-center gap-2">
                  <FiBarChart className="text-indigo-500" />
                  Residuals Independent:{" "}
                  <span
                    className={`font-semibold ${
                      f.residuals_independent
                        ? "text-green-600"
                        : "text-red-500"
                    }`}
                  >
                    {f.residuals_independent ? "Yes" : "No"}
                  </span>
                </p>
              )}

              <p className="text-sm text-gray-600 mb-4">
                Notes: {f.notes || "No action yet"}
              </p>

              <button
                className="bg-green-600 text-white px-4 py-2 rounded-md shadow hover:bg-green-700 transition disabled:opacity-50"
                onClick={() => approveForecast(f.id)}
                disabled={f.notes?.includes("Approved")}
              >
                {f.notes?.includes("Approved")
                  ? "✔️ Approved"
                  : "Approve Forecast"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
