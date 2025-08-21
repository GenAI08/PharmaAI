import React, { useEffect, useState } from "react";
import {
  FiDatabase,
  FiBarChart2,
  FiCalendar,
  FiCpu,
  FiTarget,
  FiColumns,
  FiAward,
} from "react-icons/fi";

// Icon mapping for different metrics
const metricIcons = {
  "Total Uploads": <FiDatabase className="text-blue-500" size={20} />,
  "Total Forecasts": <FiBarChart2 className="text-green-500" size={20} />,
  "Last Model Update": <FiCalendar className="text-purple-500" size={20} />,
  "Latest Model": <FiCpu className="text-orange-500" size={20} />,
  "Forecast Target": <FiTarget className="text-red-500" size={20} />,
  "Target Column": <FiColumns className="text-indigo-500" size={20} />,
  "Accuracy Score": <FiAward className="text-yellow-500" size={20} />,
};

export default function DashboardScreen() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await fetch("http://localhost:8000/api/dashboard/metrics");
        if (!response.ok) throw new Error("Network response was not ok");
        const result = await response.json();
        setData(result);
      } catch (err) {
        setError("Failed to load dashboard data. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const featureList = data?.features_used
    ? data.features_used.split(",").map((f) => f.trim())
    : [];

  if (loading || error || !data) {
    return (
      <div className="flex flex-col items-center justify-center w-full bg-gray-50 p-8 min-h-[400px]">
        {loading ? (
          <>
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
            <h2 className="text-xl font-medium text-gray-700">Loading dashboard metrics...</h2>
            <p className="text-gray-500">Please wait while we gather your data</p>
          </>
        ) : error ? (
          <>
            <div className="bg-red-100 p-4 rounded-full mb-4">
              <FiDatabase className="text-red-500" size={24} />
            </div>
            <h2 className="text-xl font-medium text-gray-700 mb-2">Error loading data</h2>
            <p className="text-gray-500 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </>
        ) : (
          <>
            <div className="bg-yellow-100 p-4 rounded-full mb-4">
              <FiDatabase className="text-yellow-500" size={24} />
            </div>
            <h2 className="text-xl font-medium text-gray-700">No data available</h2>
            <p className="text-gray-500">There is no dashboard data to display</p>
          </>
        )}
      </div>
    );
  }

  function getTooltipText(text, maxLen = 18) {
    return text.length > maxLen ? text : "";
  }

  return (
    <div className="w-full text-gray-700">
      {/* Header */}
      <div className="mb-8">
        <h1 className="screen-heading flex items-center gap-3 text-black-900">
          <span className="bg-black-100 p-2 rounded-lg">
            <FiBarChart2 className="text-black-600" size={28} />
          </span>
          Dashboard Overview
        </h1>
        <p className="text-base text-gray-600 mt-2">
          Insights and metrics about your forecasting system
        </p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-6 mb-8">
        {Object.entries({
          "Total Uploads": data.total_uploads,
          "Total Forecasts": data.total_forecasts,
          "Last Model Update": data.last_model_update,
          "Latest Model": data.latest_model,
          "Forecast Target": data.forecast_target,
          "Target Column": data.target_column,
          "Accuracy Score": `${data.accuracy}%`,
        }).map(([title, value]) => (
          <MetricCard
            key={title}
            title={title}
            value={value}
            tooltip={
              ["Forecast Target", "Target Column", "Latest Model"].includes(title)
                ? getTooltipText(String(value))
                : undefined
            }
          />
        ))}
      </div>

      {/* Features */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-8">
        <div className="p-6 border-b border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="bg-purple-100 p-2 rounded-lg">
              <FiCpu className="text-purple-600" size={20} />
            </span>
            <h2 className="text-xl font-semibold text-gray-800">Model Features</h2>
          </div>
          <p className="text-gray-500 text-sm mt-1 sm:mt-0">
            Features used in the current forecasting model
          </p>
        </div>
        <div className="p-6">
          {featureList.length > 0 ? (
            <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 gap-4">
              {featureList.map((feature, i) => (
                <div
                  key={i}
                  className="bg-gray-50 px-4 py-3 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2 overflow-x-auto max-w-full">
                    <span className="bg-blue-100 p-1 rounded-full">
                      <FiColumns className="text-blue-500" size={14} />
                    </span>
                    <span
                      className="font-medium text-gray-700 truncate"
                      title={feature.length > 25 ? feature : ""}
                    >
                      {feature}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-400 italic">No features listed in the current model</p>
            </div>
          )}
        </div>
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-10">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col gap-2">
          <h3 className="font-medium text-gray-800 mb-4 flex items-center gap-2">
            <FiCpu className="text-orange-500" />
            Model Information
          </h3>
          <InfoRow label="Model Type" value={data.latest_model} tooltip={getTooltipText(data.latest_model, 22)} />
          <InfoRow label="Last Updated" value={data.last_model_update} />
          <InfoRow label="Accuracy" value={`${data.accuracy}%`} extraClass="text-green-600" />
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col gap-2">
          <h3 className="font-medium text-gray-800 mb-4 flex items-center gap-2">
            <FiTarget className="text-red-500" />
            Forecast Target
          </h3>
          <InfoRow label="Target Variable" value={data.forecast_target} tooltip={getTooltipText(data.forecast_target, 16)} />
          <InfoRow label="Column Name" value={data.target_column} tooltip={getTooltipText(data.target_column, 16)} />
          <InfoRow label="Total Forecasts" value={data.total_forecasts} />
        </div>
      </div>
    </div>
  );
}

// =================== Components ===================

function MetricCard({ title, value, tooltip }) {
  const isTextLong = typeof value === "string" && value.length > 19;
  const showProgress = ["Total Uploads", "Total Forecasts"].includes(title);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex flex-col justify-between hover:shadow-md transition-all group">
      <div className="flex items-center gap-3 mb-3">
        {metricIcons[title] || <FiDatabase className="text-gray-500" size={20} />}
        <h3 className="text-sm font-medium text-gray-500 whitespace-nowrap">{title}</h3>
      </div>
      <div>
        <p
          className="text-2xl font-bold text-gray-800 truncate"
          title={tooltip || (isTextLong ? String(value) : undefined)}
        >
          {isTextLong ? `${String(value).slice(0, 19)}...` : value}
          {title === "Accuracy Score" && (
            <span className="text-sm ml-1 font-normal text-gray-500">accuracy</span>
          )}
        </p>
        {showProgress && (
          <div className="mt-2">
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all"
                  style={{ width: `${Math.min(Number(value) / 10, 100)}%` }}
                />
              </div>
              <span className="text-xs text-gray-500">{value}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value, extraClass = "", tooltip }) {
  const isLong = typeof value === "string" && value.length > 20;
  return (
    <div className="flex justify-between border-b border-gray-100 pb-2 items-center gap-4">
      <span className="text-gray-500 whitespace-nowrap">{label}</span>
      <span
        className={`font-medium max-w-xs md:max-w-xs lg:max-w-md truncate text-right ${extraClass}`}
        title={tooltip || (isLong ? String(value) : undefined)}
      >
        {isLong ? `${String(value).slice(0, 20)}...` : value}
      </span>
    </div>
  );
}
