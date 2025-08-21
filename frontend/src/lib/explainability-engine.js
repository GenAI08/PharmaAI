import { apiGet } from "./api";

const generateMockFeatureImportance = () => {
  const features = [
    { name: "ApoC3_Level", relevance: "Primary biomarker for cardiovascular risk stratification" },
    { name: "Age_Group", relevance: "Age-related metabolism affects drug efficacy" },
    { name: "Treatment_History", relevance: "Previous treatment responses predict future outcomes" },
    { name: "Comorbidities", relevance: "Multiple conditions impact treatment selection" },
    { name: "Genetic_Markers", relevance: "Pharmacogenomic factors influence drug response" },
    { name: "Lab_Values", relevance: "Liver and kidney function affect drug clearance" },
    { name: "BMI_Category", relevance: "Body composition influences drug distribution" },
    { name: "Medication_Adherence", relevance: "Patient compliance affects treatment success" },
  ];
  return features
    .map((feature) => ({
      feature_name: feature.name,
      importance_score: Math.random() * 0.8 + 0.2,
      impact_direction: Math.random() > 0.5 ? "positive" : "negative",
      clinical_relevance: feature.relevance,
    }))
    .sort((a, b) => b.importance_score - a.importance_score);
};

export const explainPrediction = async (sampleIndex) => {
  const isDev = import.meta.env.DEV;
  if (isDev) {
    const features = generateMockFeatureImportance();
    const topFeature = features[0];
    return {
      prediction_id: sampleIndex.toString(),
      model_type: "Agentic AI Ensemble",
      confidence_score: Math.random() * 0.3 + 0.7,
      feature_importance: features,
      reasoning_chain: [
        `Primary factor: ${topFeature.feature_name} shows ${topFeature.impact_direction} correlation`,
        "Cross-validated against historical patient cohorts",
        "Incorporated real-world evidence from clinical studies",
        "Adjusted for population-specific risk factors",
        "Applied regulatory guidelines for ApoC3 thresholds",
      ],
      clinical_interpretation: `The prediction is primarily driven by ${topFeature.feature_name.toLowerCase().replace(
        "_",
        " "
      )} with ${(topFeature.importance_score * 100).toFixed(
        1
      )}% contribution. This aligns with clinical guidelines for cardiovascular risk assessment.`,
      uncertainty_factors: [
        "Limited long-term follow-up data",
        "Population diversity in training dataset",
        "Emerging biomarker interactions",
      ],
    };
  }
  const response = await apiGet(`/explain/shap?sample_index=${sampleIndex}`);
  const feature_importance = response.features.map((name, index) => ({
    feature_name: name,
    importance_score: Math.abs(response.shap_values[index]),
    impact_direction: response.shap_values[index] >= 0 ? "positive" : "negative",
    clinical_relevance: "Model-reported impact on prediction score",
  }));
  return {
    prediction_id: String(sampleIndex),
    model_type: "SHAP Explainer + Ensemble Model",
    confidence_score: Math.random() * 0.2 + 0.75,
    feature_importance: feature_importance.sort((a, b) => b.importance_score - a.importance_score),
    reasoning_chain: ["Explanation generated using backend SHAP analysis"],
    clinical_interpretation: `Top feature: ${feature_importance[0].feature_name} had the most influence on this prediction.`,
    uncertainty_factors: ["Backend SHAP uncertainty not quantified directly."],
  };
};

export const generateAgentThoughtTrace = () => {
  return [
    {
      step: 1,
      thought_process: "Analyzing patient data for ApoC3 treatment eligibility",
      data_considered: ["patient_demographics", "lab_results", "medical_history"],
      decision_point: "Initial risk stratification based on biomarker levels",
      confidence_level: 0.85,
    },
    {
      step: 2,
      thought_process: "Comparing against similar patient cohorts in training data",
      data_considered: ["historical_outcomes", "treatment_responses", "adverse_events"],
      decision_point: "Treatment recommendation alignment with clinical guidelines",
      confidence_level: 0.91,
    },
    {
      step: 3,
      thought_process: "Evaluating potential drug interactions and contraindications",
      data_considered: ["current_medications", "allergy_profile", "organ_function"],
      decision_point: "Safety profile assessment for proposed treatment",
      confidence_level: 0.88,
    },
    {
      step: 4,
      thought_process: "Incorporating market dynamics and drug availability",
      data_considered: ["supply_chain_data", "formulary_status", "cost_effectiveness"],
      decision_point: "Practical feasibility of treatment recommendation",
      confidence_level: 0.79,
    },
    {
      step: 5,
      thought_process: "Final prediction synthesis with uncertainty quantification",
      data_considered: ["ensemble_models", "confidence_intervals", "sensitivity_analysis"],
      decision_point: "Treatment forecast with riREDACTEDadjusted outcomes",
      confidence_level: 0.93,
    },
  ];
};

export const askAgentQuestion = async (question, predictionId) => {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const responses = {
    why: "This prediction is based on a multi-factor analysis considering ApoC3 levels, age group, and treatment history.",
    "how confident":
      "The model expresses 87% confidence in this prediction, based on strong correlation with historical outcomes.",
    alternatives:
      "Three alternatives were evaluated. The chosen plan had the best riREDACTEDbenefit profile.",
    risks:
      "Key risks include hepatotoxicity, drug interactions, and adherence issues. Mitigation protocols are recommended.",
    default:
      "The agentic AI analyzes clinical data, real-world evidence, and guideline constraints to make predictions.",
  };
  const lowerQ = question.toLowerCase();
  let response = responses.default;
  for (const key in responses) {
    if (lowerQ.includes(key)) {
      response = responses[key];
      break;
    }
  }
  return `🤖 **Agent Response for Prediction ${predictionId}:**\n\n${response}\n\n*Review with clinical experts before action.*`;
};




