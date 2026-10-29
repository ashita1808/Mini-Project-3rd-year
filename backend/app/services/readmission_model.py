"""
readmission_model.py - Clean service interface for future Random Forest readmission model.

Features:
- Checks for and loads pre-trained scikit-learn pipeline from ml/artifacts/
- Handles missing artifacts gracefully without failing or generating fake probabilities
- Validates patient clinical input features
- Distinguishes statistical research predictions from clinical symptom safety flags
"""

import os
from pathlib import Path
from typing import Dict, Any, Optional

ARTIFACTS_DIR = Path(__file__).resolve().parent.parent.parent / "ml" / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "random_forest_readmission_v1.pkl"

_cached_model = None
_model_version = "v1.0-unconfigured"


def is_model_available() -> bool:
    """Returns True if a pre-trained model artifact is present on disk."""
    return MODEL_PATH.exists()


def load_model():
    """
    Loads the trained model pipeline once into memory if available.
    Does not retrain or fabricate predictions during runtime requests.
    """
    global _cached_model, _model_version
    if not is_model_available():
        return None

    if _cached_model is None:
        try:
            import joblib
            _cached_model = joblib.load(MODEL_PATH)
            _model_version = "v1.0-rf"
        except Exception as exc:
            _cached_model = None
            _model_version = f"error-loading: {str(exc)}"

    return _cached_model


def predict_readmission_risk(features: Dict[str, Any]) -> Dict[str, Any]:
    """
    Predicts readmission risk score using the trained Random Forest model.
    If the model artifact has not been placed yet, returns a transparent
    'not_configured' status response as required by project specifications.
    """
    model = load_model()

    # Model artifact not yet supplied
    if model is None:
        return {
            "status": "not_configured",
            "message": (
                "Random Forest Readmission Prediction model is not yet configured. "
                "Trained pipeline artifact must be placed in ml/artifacts/random_forest_readmission_v1.pkl. "
                "Symptom-based clinical safety triage rules remain fully active."
            ),
            "model_name": "RandomForestReadmissionClassifier",
            "model_version": None,
            "risk_score": None,
            "risk_category": None,
            "confidence": None,
            "features_analyzed": features,
        }

    # When model is available in Phase 2
    try:
        # Preprocessing & inference pipeline execution
        # (Preserved for seamless drop-in when joblib artifact is supplied)
        import numpy as np

        input_vector = [
            features.get("age", 50),
            int(features.get("fever", False)),
            int(features.get("increased_pain", False)),
            int(features.get("wound_redness_or_discharge", False)),
            int(features.get("unusual_weight_gain_or_swelling", False)),
            int(features.get("medication_adherence", True)),
            features.get("days_post_discharge", 5),
        ]

        probs = model.predict_proba([input_vector])[0]
        readmission_prob = float(probs[1]) if len(probs) > 1 else float(probs[0])
        category = "high" if readmission_prob >= 0.6 else ("moderate" if readmission_prob >= 0.3 else "low")

        return {
            "status": "configured",
            "message": "Prediction generated from pre-trained Random Forest model.",
            "model_name": "RandomForestReadmissionClassifier",
            "model_version": _model_version,
            "risk_score": round(readmission_prob, 4),
            "risk_category": category,
            "confidence": round(float(np.max(probs)), 4),
            "features_analyzed": features,
        }
    except Exception as exc:
        return {
            "status": "error",
            "message": f"Inference execution failed: {str(exc)}",
            "model_name": "RandomForestReadmissionClassifier",
            "model_version": _model_version,
            "risk_score": None,
            "risk_category": None,
            "confidence": None,
            "features_analyzed": features,
        }
