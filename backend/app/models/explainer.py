# app/models/explainer.py

import shap
import pandas as pd

def explain_prediction(model, training_data: pd.DataFrame, input_index: int = 0):
    explainer = shap.Explainer(model, training_data)
    shap_values = explainer(training_data)

    base_value = float(shap_values.base_values[input_index])
    feature_names = training_data.columns
    values = shap_values.values[input_index]

    return {
        "base_value": round(base_value, 4),
        "shap_values": {
            feature: round(float(shap_val), 4)
            for feature, shap_val in zip(feature_names, values)
        },
        "features": training_data.iloc[input_index].to_dict()
    }
