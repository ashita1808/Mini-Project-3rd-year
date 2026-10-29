"""
predictions.py - Machine Learning Readmission Risk Prediction API endpoint.

Prepares the interface for integrating a separately trained Random Forest model.
Does not generate fake probabilities; reports transparent status until model artifact is supplied.
"""

from fastapi import APIRouter
from app.schemas import ReadmissionPredictionRequest, ReadmissionPredictionResponse
from app.services.readmission_model import predict_readmission_risk

router = APIRouter(prefix="/api/predictions", tags=["ML Predictions"])


@router.post(
    "/readmission",
    response_model=ReadmissionPredictionResponse,
    summary="Predict 30-Day Readmission Risk (Random Forest Interface)",
)
def predict_readmission(payload: ReadmissionPredictionRequest):
    """
    ML Endpoint for 30-day post-discharge readmission risk prediction.
    If the pre-trained model artifact is not yet integrated in ml/artifacts/,
    returns a clear, structured 'not_configured' status as required by the specification.
    """
    features = {
        "age": payload.age,
        "condition": payload.condition,
        "days_post_discharge": payload.days_post_discharge,
        "fever": payload.fever,
        "increased_pain": payload.increased_pain,
        "wound_redness_or_discharge": payload.wound_redness_or_discharge,
        "unusual_weight_gain_or_swelling": payload.unusual_weight_gain_or_swelling,
        "medication_adherence": payload.medication_adherence,
    }

    result = predict_readmission_risk(features)
    return result
