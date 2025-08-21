import { apiPost } from "./api";

export const runScenarioSimulation = async (config) => {
  const isDev = import.meta.env.DEV;
  if (isDev) {
    console.log("⚙️ Using mock scenario simulation (dev mode)");
    const baseline = Array.from({ length: 12 }, (_, i) => 1000 + i * 50 + Math.random() * 100);
    let impactFactor = 1.0;
    let narrative = "";
    let riskLevel = "Low";
    switch (config.market_event) {
      case "competitor_launch":
        impactFactor = 0.75;
        narrative = `Competitor launch reduces market share by 25%. ApoC3 threshold of ${config.apoc3_threshold} mg/dL creates patient segmentation. Pricing factor ${config.pricing_factor}x affects adoption rates.`;
        riskLevel = "High";
        break;
      case "policy_change":
        impactFactor = config.pricing_factor > 1.2 ? 0.85 : 1.15;
        narrative = `Policy changes impact reimbursement. ${
          config.pricing_factor > 1.2 ? "Higher costs reduce" : "Better coverage increases"
        } patient access by ${Math.abs((impactFactor - 1) * 100).toFixed(0)}%.`;
        riskLevel = config.pricing_factor > 1.2 ? "Medium" : "Low";
        break;
      case "supply_drop":
        impactFactor = 0.6;
        narrative = `Supply chain disruption causes 40% reduction in availability. Patient cohorts with ApoC3 > ${config.apoc3_threshold} prioritized.`;
        riskLevel = "Critical";
        break;
      default:
        narrative = `Baseline scenario with ApoC3 threshold ${config.apoc3_threshold} mg/dL and pricing factor ${config.pricing_factor}x. Market conditions stable.`;
        break;
    }
    const scenario = baseline.map((val) => Math.round(val * impactFactor));
    return {
      baseline_forecast: baseline,
      scenario_forecast: scenario,
      impact_narrative: narrative,
      risk_assessment: riskLevel,
      confidence_score: Math.random() * 0.3 + 0.7,
    };
  }
  return await apiPost("/scenario/simulate", config);
};

export const generateAgentReasoning = (scenario) => {
  return `
🤖 Agent Analysis:

1. **Market Dynamics**: Analyzing "${scenario.market_event}" impact on ApoC3 treatment
2. **Patient Segmentation**: Threshold ${scenario.apoc3_threshold} mg/dL creates treatment cohorts
3. **Economic Factors**: Pricing factor ${scenario.pricing_factor}x affects market access
4. **Temporal Analysis**: Launch date is ${scenario.drug_launch_date}
5. **Risk Mitigation**: Recommend adaptive monitoring based on scenario dynamics

The agentic AI system recommends continuous review of patient access and treatment elasticity.
`.trim();
};




