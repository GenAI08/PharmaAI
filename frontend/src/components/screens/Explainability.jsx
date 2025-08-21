import React, { useState } from "react";

export default function ExplainabilityScreen() {
  const [features, setFeatures] = useState({
    ApoC3: 135,
    Age: 58,
  });
  const [sampleIndex, setSampleIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (key, value) => {
    setFeatures({ ...features, [key]: parseFloat(value) || 0 });
  };

  const runSHAP = async () => {
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("http://localhost:8000/api/shap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sample_index: sampleIndex, features }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || "Failed to get SHAP explanation");
      }

      const data = await res.json();
      setResult(data.explanation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred");
      console.error("SHAP Error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto text-gray-700">
      <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-8 text-black">
        🔍 SHAP Explainability Dashboard
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Feature Inputs */}
        <div className="bg-white shadow-lg rounded-xl p-6 border border-gray-200">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">Feature Inputs</h2>
          <div className="space-y-4">
            {Object.entries(features).map(([key, val]) => (
              <div key={key}>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                  {key}
                </label>
                <input
                  type="number"
                  value={val}
                  onChange={(e) => handleChange(key, e.target.value)}
                  className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                />
              </div>
            ))}

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                Sample Index
              </label>
              <input
                type="number"
                value={sampleIndex}
                onChange={(e) => setSampleIndex(parseInt(e.target.value) || 0)}
                className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-blue-500 focus:border-blue-500 shadow-sm"
              />
            </div>

            <button
              onClick={runSHAP}
              disabled={isLoading}
              className={`w-full py-2 px-4 rounded-md text-white text-sm font-semibold shadow-md transition-all duration-200 ${
                isLoading
                  ? "bg-blue-400"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {isLoading ? "Calculating SHAP..." : "Run SHAP Analysis"}
            </button>

            {error && <div className="text-sm text-red-600 mt-2">⚠️ {error}</div>}
          </div>
        </div>

        {/* SHAP Results */}
        <div className="bg-white shadow-lg rounded-xl p-6 border border-gray-200">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">
            Explanation Results
          </h2>
          {isLoading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-500 border-t-transparent"></div>
            </div>
          ) : !result ? (
            <div className="text-gray-500 bg-gray-50 border border-gray-200 p-4 rounded-md">
              No results yet. Click "Run SHAP Analysis" to generate an explanation.
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <strong className="text-gray-700">Base Value:</strong>
                <span className="ml-2 font-mono text-blue-700">
                  {result.base_value.toFixed(4)}
                </span>
              </div>

              <div>
                <strong className="text-gray-700">SHAP Values:</strong>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  {Object.entries(result.shap_values).map(([key, val]) => (
                    <li key={key} className="text-sm">
                      <span className="font-medium text-gray-600">{key}:</span>
                      <span className="ml-1 text-blue-600 font-mono">
                        {Number(val).toFixed(4)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <strong className="text-gray-700">Input Features:</strong>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  {Object.entries(result.features).map(([key, val]) => (
                    <li key={key} className="text-sm">
                      <span className="font-medium text-gray-600">{key}:</span>
                      <span className="ml-1 text-green-600 font-mono">
                        {Number(val).toFixed(4)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
