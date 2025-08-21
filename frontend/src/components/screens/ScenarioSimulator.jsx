import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

const riskColors = {
  Low: "bg-green-100 text-green-800 border-green-300",
  Medium: "bg-yellow-100 text-yellow-900 border-yellow-300",
  High: "bg-red-100 text-red-800 border-red-300",
  Unknown: "bg-gray-100 text-gray-800 border-gray-300",
};

const confidenceColors = (score) => {
  if (score >= 0.85) return "text-green-700";
  if (score >= 0.6) return "text-yellow-600";
  return "text-red-600";
};

export default function ScenarioSimulator() {
  const [config, setConfig] = useState({
    apoc3_threshold: 35,
    drug_launch_date: new Date().toISOString().split("T")[0],
    pricing_factor: 1.0,
    market_event: "competitor_launch",
  });

  const [output, setOutput] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setConfig((prev) => ({
      ...prev,
      [name]:
        name === "pricing_factor" || name === "apoc3_threshold"
          ? parseFloat(value) || 0
          : value,
    }));
  };

  const runScenario = async () => {
    setLoading(true);
    setError(null);
    setOutput(null);

    try {
      const res = await fetch("http://localhost:8000/api/scenario/simulate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(config),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Server error (${res.status}): ${errorText}`);
      }

      const data = await res.json();

      const normalizedOutput = {
        filename_used: data.filename_used,
        baseline: data.baseline,
        baseline_forecast: Array.isArray(data.baseline)
          ? data.baseline
          : Object.values(data.baseline || {}),
        scenario_forecast: data.scenario_forecast,
        narrative: data.narrative || "No narrative provided",
        risk_level: data.risk_level || "Unknown",
        confidence_score: data.confidence_score || 0,
      };

      setOutput(normalizedOutput);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Unknown error occurred";
      setError(errorMessage);
    }

    setLoading(false);
  };

  const eventOptions = [
    { value: "competitor_launch", label: "Competitor Launch 🚀" },
    { value: "policy_change", label: "Policy Change 📜" },
    { value: "supply_drop", label: "Supply Disruption 🏭" },
    { value: "baseline", label: "Baseline Scenario 📈" },
  ];

  const formatForecast = (forecast) => {
    if (!forecast) return "No data";

    if (Array.isArray(forecast)) {
      const nums = forecast.slice(0, 6).map((val, idx) => (
        <span
          key={idx}
          className="inline-block mx-1 px-2 py-1 rounded bg-blue-100 text-blue-800 text-sm"
        >
          {val.toFixed(0)}
        </span>
      ));
      return (
        <>
          {nums}
          {forecast.length > 6 && (
            <span className="ml-2 text-gray-400">...</span>
          )}
        </>
      );
    }

    if (typeof forecast === "object") {
      return (
        <>
          {Object.entries(forecast)
            .slice(0, 3)
            .map(([key, val]) => (
              <span
                key={key}
                className="inline-block mr-2 px-2 py-1 rounded bg-sky-100 text-sky-800 text-sm"
              >
                {key}: {val.toFixed(1)}
              </span>
            ))}
          <span className="ml-2 text-gray-400">...</span>
        </>
      );
    }

    return "Invalid data format";
  };

  return (
    <div className="w-full text-gray-700">
      {/* Dynamic Page Header */}
      <header className="w-full mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="screen-heading text-black">
              🧪 Scenario Simulator
            </h1>
            <p className="text-base text-gray-600">
              Simulate key market parameters and analyze AI-generated risk and
              forecast projections.
            </p>
          </div>
          <div className="text-sm text-gray-600 font-medium border border-gray-300 px-4 py-2 rounded-xl shadow-sm">
            Pharma Risk AI Engine v1.0
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow border border-gray-100">
          <CardContent className="p-6 space-y-5">
            <h2 className="text-lg font-semibold">Market Parameters</h2>
            <div>
              <label className="block text-sm font-medium mb-1">
                ApoC3 Threshold: {config.apoc3_threshold} mg/dL
              </label>
              <input
                type="range"
                name="apoc3_threshold"
                min={10}
                max={300}
                value={config.apoc3_threshold}
                onChange={handleChange}
                className="w-full"
              />
              <p className="text-xs text-gray-500">
                Treatment eligibility threshold
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Drug Launch Date
              </label>
              <Input
                name="drug_launch_date"
                type="date"
                value={config.drug_launch_date}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Pricing Index: {(config.pricing_factor * 100).toFixed(0)}%
              </label>
              <input
                type="range"
                name="pricing_factor"
                min={0.5}
                max={2.0}
                step={0.05}
                value={config.pricing_factor}
                onChange={handleChange}
                className="w-full"
              />
              <p className="text-xs text-gray-500">
                Relative to current market pricing
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow border border-gray-100">
          <CardContent className="p-6 space-y-5">
            <h2 className="text-lg font-semibold">Market Events</h2>
            <div>
              <label className="block text-sm font-medium mb-1">
                Event Type
              </label>
              <select
                name="market_event"
                value={config.market_event}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded px-3 py-2"
              >
                {eventOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <Button
              onClick={runScenario}
              disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-700"
            >
              {loading ? "Running..." : "▶ Run Simulation"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {error && (
        <Alert className="border-red-200 bg-red-50">
          <AlertDescription className="text-red-800">
            ⚠️ {error}
          </AlertDescription>
        </Alert>
      )}

      {output && (
        <div className="space-y-6">
          <Card className="border border-blue-100 shadow">
            <CardContent className="p-6">
              <h2 className="text-xl font-bold mb-3">Analysis Narrative</h2>
              <p className="text-gray-800 whitespace-pre-line">
                {output.narrative}
              </p>
              {output.filename_used && (
                <p className="text-xs text-gray-500 mt-3">
                  📊 Data source: {output.filename_used}
                </p>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Metric
              title="🎯 Risk Level"
              value={output.risk_level}
              className={riskColors[output.risk_level] || riskColors.Unknown}
            />
            <Metric
              title="📊 Confidence Score"
              value={`${(output.confidence_score * 100).toFixed(1)}%`}
              valueClass={confidenceColors(output.confidence_score)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-indigo-50 border border-indigo-100 shadow">
              <CardContent className="p-5">
                <h3 className="text-lg font-semibold mb-2">
                  📈 Baseline Forecast
                </h3>
                <div className="text-gray-700 font-mono flex flex-wrap items-center">
                  {formatForecast(output.baseline_forecast)}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-purple-50 border border-purple-100 shadow">
              <CardContent className="p-5">
                <h3 className="text-lg font-semibold mb-2">
                  🎯 Scenario Forecast
                </h3>
                <div className="text-gray-700 font-mono flex flex-wrap items-center">
                  {formatForecast(output.scenario_forecast)}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ title, value, className = "", valueClass = "" }) {
  return (
    <Card className={`border ${className}`}>
      <CardContent className="p-5">
        <p className="text-sm text-gray-500">{title}</p>
        <p className={`text-2xl font-bold mt-2 ${valueClass}`}>{value}</p>
      </CardContent>
    </Card>
  );
}
