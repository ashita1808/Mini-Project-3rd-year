"""
checkin_service.py - Manages daily post-discharge check-in processing, persistence, and rule triage.
"""

from typing import Tuple, List
from sqlalchemy.orm import Session
from app.models import Patient, CheckIn, ReviewFlag
from app.schemas import CheckInCreate
from app.services.symptom_rules import evaluate_checkin_symptoms
from app.translation import TranslationError, resolve_language, translate_message


def record_checkin(
    db: Session,
    patient: Patient,
    checkin_in: CheckInCreate,
) -> Tuple[CheckIn, str]:
    """
    Saves a daily check-in, applies multilingual translation from Indian languages to English,
    evaluates clinical symptom rules, generates review flags, and updates the database.
    Returns (checkin_model, urgent_advisory_message).
    """
    # 1. Keep the original unchanged and persist translation failures without losing it.
    original_notes = checkin_in.additional_notes
    detected_lang = resolve_language(original_notes, checkin_in.patient_language)
    english_notes = None
    translation_status = "not_required"
    translation_error = None
    try:
        translation_result = translate_message(
            message=original_notes,
            language=checkin_in.patient_language,
        )
        english_notes = translation_result.english_translation
        detected_lang = translation_result.original_language
        translation_status = translation_result.translation_status
    except TranslationError as exc:
        translation_status = "failed"
        translation_error = str(exc)

    # 2. Evaluate symptoms using rule engine
    flags_data, review_status, urgent_advisory = evaluate_checkin_symptoms(
        fever=checkin_in.fever,
        increased_pain=checkin_in.increased_pain,
        wound_redness_or_discharge=checkin_in.wound_redness_or_discharge,
        unusual_weight_gain_or_swelling=checkin_in.unusual_weight_gain_or_swelling,
        medication_adherence=checkin_in.medication_adherence,
        condition=patient.condition,
    )

    # 3. Create and persist CheckIn record
    checkin = CheckIn(
        patient_id=patient.id,
        reported_mood=checkin_in.reported_mood,
        fever=checkin_in.fever,
        increased_pain=checkin_in.increased_pain,
        wound_redness_or_discharge=checkin_in.wound_redness_or_discharge,
        unusual_weight_gain_or_swelling=checkin_in.unusual_weight_gain_or_swelling,
        medication_adherence=checkin_in.medication_adherence,
        original_notes=original_notes,
        detected_language=detected_lang,
        additional_notes=english_notes,
        translation_status=translation_status,
        translation_error=translation_error,
        review_status=review_status,
    )
    db.add(checkin)
    db.flush()  # Flush to populate checkin.id for foreign keys

    # 4. Create ReviewFlag records for each triggered rule
    created_flags: List[ReviewFlag] = []
    for flag_item in flags_data:
        flag = ReviewFlag(
            patient_id=patient.id,
            checkin_id=checkin.id,
            flag_type=flag_item.flag_type,
            severity=flag_item.severity,
            reason=flag_item.reason,
            status="pending",
        )
        db.add(flag)
        created_flags.append(flag)

    db.commit()
    db.refresh(checkin)

    return checkin, urgent_advisory
