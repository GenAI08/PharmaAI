import { apiGet, apiPost } from "./api";

export const getGovernanceLogs = async () => {
  const isDev = import.meta.env.DEV;
  if (isDev) {
    const logs = Array.from({ length: 50 }, (_, i) => {
      const timestamp = new Date();
      timestamp.setHours(timestamp.getHours() - Math.random() * 720);
      const actionTypes = [
        "prediction",
        "model_update",
        "data_access",
        "export",
        "human_override",
      ];
      const riskLevels = ["low", "medium", "high", "critical"];
      const models = ["Prophet-v2.1", "XGBoost-v1.8", "LSTM-v3.0", "AgenticAI-v1.2"];
      const actionType = actionTypes[Math.floor(Math.random() * actionTypes.length)];
      const humanOverride = Math.random() < 0.15;
      return {
        id: `log_${String(i + 1).padStart(4, "0")}`,
        timestamp: timestamp.toISOString(),
        action_type: actionType,
        model_used: models[Math.floor(Math.random() * models.length)],
        decision_context: "Cohort analysis for ApoC3 > 150 mg/dL",
        ai_reasoning: `Confidence: ${(Math.random() * 0.3 + 0.7).toFixed(2)} — driven by biomarkers.`,
        human_override: humanOverride,
        override_reason: humanOverride ? "Clinical override based on judgement" : undefined,
        compliance_flags: Math.random() < 0.1 ? ["data_quality_warning"] : [],
        risk_level: riskLevels[Math.floor(Math.random() * riskLevels.length)],
        audit_trail: `User: analyst_${Math.floor(Math.random() * 5) + 1} | Session: ${Date.now()}`,
      };
    });
    return logs;
  }
  return await apiGet("/governance/logs");
};

export const logDecision = async (
  actionType,
  context,
  modelUsed,
  aiReasoning,
  humanOverride = false,
  overrideReason
) => {
  const payload = {
    action_type: actionType,
    model_used: modelUsed,
    decision_context: context,
    ai_reasoning: aiReasoning,
    human_override: humanOverride,
    override_reason: overrideReason || "",
  };
  const isDev = import.meta.env.DEV;
  if (isDev) {
    console.log("📝 Mock log saved:", payload);
    return {
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      ...payload,
      compliance_flags: [],
      risk_level: humanOverride ? "medium" : "low",
      audit_trail: `User: mock_user | Session: ${Date.now()}`,
    };
  }
  return await apiPost("/governance/log", payload);
};

export const generateComplianceReport = (logs) => {
  const humanOverrides = logs.filter((log) => log.human_override).length;
  const riskDistribution = logs.reduce((acc, log) => {
    acc[log.risk_level] = (acc[log.risk_level] || 0) + 1;
    return acc;
  }, {});
  const complianceScore = Math.max(0, 100 - (humanOverrides / logs.length) * 100 * 2);
  return {
    period: `${new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]} to ${new Date()
      .toISOString()
      .split("T")[0]}`,
    total_decisions: logs.length,
    ai_decisions: logs.length - humanOverrides,
    human_overrides: humanOverrides,
    compliance_score: Math.round(complianceScore),
    risk_distribution: riskDistribution,
    validation_status: complianceScore > 85 ? "validated" : "pending",
  };
};




