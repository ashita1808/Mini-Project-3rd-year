import os
import sys
from pathlib import Path

import pytest
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault(
    "CAREBRIDGE_DATABASE_PATH", str(BACKEND_DIR / "translation_test.db")
)

from app import database
from app.database import Base
from app.models import CheckIn, Patient
from app.schemas import CheckInCreate
from app.services import checkin_service
from app.translation import TranslationError, translate_message


@pytest.mark.parametrize(
    ("language", "message", "translation"),
    [
        ("hindi", "आज मुझे बुखार है।", "I have a fever today."),
        ("marathi", "मला आज ताप आहे।", "I have a fever today."),
        ("bengali", "আজ আমার জ্বর আছে।", "I have a fever today."),
        ("tamil", "எனக்கு இன்று காய்ச்சல் உள்ளது.", "I have a fever today."),
    ],
)
def test_translation_supported_languages(language, message, translation):
    result = translate_message(message, language)

    assert result.original_language == language
    assert result.english_translation == translation
    assert result.translation_status == "translated"


def test_empty_message_skips_translation():
    result = translate_message("", "hindi")

    assert result.english_translation is None
    assert result.translation_status == "not_required"


def test_english_message_skips_translation():
    result = translate_message("I have a fever today.", "hindi")

    assert result.english_translation == "I have a fever today."
    assert result.translation_status == "not_required"


def test_unsupported_language_is_rejected():
    with pytest.raises(ValueError, match="Unsupported language"):
        CheckInCreate(patient_language="gu")


def test_unknown_sentence_reports_offline_phrasebook_limit():
    with pytest.raises(TranslationError, match="only translates its listed"):
        translate_message("मुझे बुखार है", "hindi")


def test_multiple_known_sentences_are_translated():
    result = translate_message(
        "आज मुझे बुखार है। मेरे पैरों में सूजन है।",
        "hindi",
    )

    assert result.english_translation == "I have a fever today. My legs are swollen."
    assert result.translation_status == "translated"


def test_existing_checkin_table_is_migrated(monkeypatch):
    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as connection:
        connection.execute(
            text(
                "CREATE TABLE check_ins ("
                "id INTEGER PRIMARY KEY, patient_id INTEGER NOT NULL, "
                "additional_notes VARCHAR(1000))"
            )
        )
        connection.execute(
            text(
                "INSERT INTO check_ins (id, patient_id, additional_notes) "
                "VALUES (1, 7, 'legacy patient note')"
            )
        )

    monkeypatch.setattr(database, "engine", engine)
    database.init_db()

    columns = {column["name"] for column in inspect(engine).get_columns("check_ins")}
    with engine.connect() as connection:
        migrated_original = connection.execute(
            text("SELECT original_notes FROM check_ins WHERE id = 1")
        ).scalar_one()

    assert "original_notes" in columns
    assert "detected_language" in columns
    assert "translation_status" in columns
    assert "translation_error" in columns
    assert migrated_original == "legacy patient note"
    engine.dispose()


def test_checkin_saves_original_and_machine_translation(monkeypatch):
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    session = sessionmaker(bind=engine)()
    patient = Patient(
        patient_id="CB-TRANSLATE-1",
        name="Translation Patient",
        age=45,
        condition="Recovery",
        discharge_date="2026-10-25",
    )
    session.add(patient)
    session.commit()

    checkin, _ = checkin_service.record_checkin(
        session,
        patient,
        CheckInCreate(
            patient_language="hindi",
            additional_notes="  आज मुझे बुखार है।  ",
        ),
    )

    stored = session.query(CheckIn).filter(CheckIn.id == checkin.id).one()
    assert stored.original_notes == "  आज मुझे बुखार है।  "
    assert stored.additional_notes == "I have a fever today."
    assert stored.english_translation == "I have a fever today."
    assert stored.detected_language == "hindi"
    assert stored.translation_status == "translated"
    session.close()
    engine.dispose()


def test_checkin_saves_original_when_translation_fails(monkeypatch):
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    session = sessionmaker(bind=engine)()
    patient = Patient(
        patient_id="CB-TRANSLATE-2",
        name="Offline Translation Patient",
        age=45,
        condition="Recovery",
        discharge_date="2026-10-25",
    )
    session.add(patient)
    session.commit()
    checkin, _ = checkin_service.record_checkin(
        session,
        patient,
        CheckInCreate(patient_language="tamil", additional_notes="எனக்கு காய்ச்சல்"),
    )

    stored = session.query(CheckIn).filter(CheckIn.id == checkin.id).one()
    assert stored.original_notes == "எனக்கு காய்ச்சல்"
    assert stored.additional_notes is None
    assert stored.translation_status == "failed"
    assert "offline demo" in stored.translation_error
    session.close()
    engine.dispose()
