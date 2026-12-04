"""
test_backend.py - Automated test suite for CareBridge AI backend.

Verifies:
1. Health endpoint.
2. Patient registration and login.
3. Password hashing security (no plaintext).
4. Protected routes reject unauthenticated requests.
5. Role-based authorization & privacy (patient cannot access other patient's record).
6. Check-in submission persists to SQLite.
7. Symptom rules generate clinical review flags.
8. Hospital dashboard calculates metrics from real database records.
9. Staff review action persists in the database.
10. ML readmission predictions endpoint returns structured 'not_configured' status.
"""

import os
import sys
from pathlib import Path

# Ensure backend directory is in sys.path
BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import sessionmaker

# Set test environment before importing app modules
TEST_DATABASE_PATH = BACKEND_DIR / "test_carebridge.db"
os.environ["CAREBRIDGE_DATABASE_PATH"] = str(TEST_DATABASE_PATH)

from app.database import Base, get_db
from app.main import app
from app.models import (
    Hospital,
    User,
    Patient,
    CheckIn,
    ReviewFlag,
    ReminderDelivery,
    ReminderPreference,
    UserRole,
    FlagStatus,
    FlagSeverity,
)
from app.security import verify_password

test_engine = create_engine(
    URL.create("sqlite", database=str(TEST_DATABASE_PATH)),
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
TEST_HOSPITAL_CODE = "A1B2C3D4E5F60718"
TEST_HOSPITAL_ID = 0


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


@pytest.fixture(autouse=True, scope="module")
def setup_test_database():
    """Initializes a clean isolated SQLite database for testing and tears it down afterwards."""
    global TEST_HOSPITAL_ID
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()
    hospital = Hospital(name="Test Hospital", invite_code=TEST_HOSPITAL_CODE)
    db.add(hospital)
    db.commit()
    TEST_HOSPITAL_ID = hospital.id
    db.close()
    yield
    Base.metadata.drop_all(bind=test_engine)
    if TEST_DATABASE_PATH.exists():
        try:
            TEST_DATABASE_PATH.unlink()
        except Exception:
            pass


def test_health_endpoint():
    """Verify GET /health returns 200 OK and healthy status."""
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert "CareBridge AI" in data["app_name"]


def test_patient_registration_and_password_hashing():
    """Verify patient registration creates user + profile and hashes password."""
    payload = {
        "name": "Test Patient",
        "email": "test.patient@example.com",
        "password": "SecretPassword123!",
        "age": 45,
        "contact": "+91 99999 11111",
        "condition": "Coronary Artery Disease",
        "discharge_date": "2026-10-25",
        "hospital_invite_code": TEST_HOSPITAL_CODE,
    }
    res = client.post("/api/auth/register", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert "access_token" in data
    assert data["role"] == "patient"
    assert data["name"] == "Test Patient"
    assert data["patient_id"] is not None

    # Check database directly for password hashing
    db = TestingSessionLocal()
    user = db.query(User).filter(User.email == "test.patient@example.com").first()
    assert user is not None
    assert user.password_hash != "SecretPassword123!"
    assert ":" in user.password_hash  # salt:hash format
    assert verify_password("SecretPassword123!", user.password_hash) is True
    db.close()


def test_patient_login():
    """Verify login with correct credentials returns valid JWT token."""
    res = client.post(
        "/api/auth/login",
        json={"email": "test.patient@example.com", "password": "SecretPassword123!"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["role"] == "patient"


def test_duplicate_patient_registration_is_rejected():
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Duplicate Patient",
            "email": "test.patient@example.com",
            "password": "AnotherPassword123!",
            "age": 45,
            "condition": "Recovery",
            "discharge_date": "2026-10-25",
            "hospital_invite_code": TEST_HOSPITAL_CODE,
        },
    )
    assert response.status_code == 400


def test_hospital_registration_invite_code_isolation_and_persistence():
    hospital_one = client.post(
        "/api/auth/register/hospital",
        json={
            "hospital_name": "Northside Care",
            "email": "northside@example.org",
            "password": "Northside123!",
        },
    )
    assert hospital_one.status_code == 201
    hospital_login = client.post(
        "/api/auth/login",
        json={
            "email": "northside@example.org",
            "password": "Northside123!",
        },
    )
    assert hospital_login.status_code == 200
    assert hospital_login.json()["role"] == "hospital_staff"
    staff_token = hospital_login.json()["access_token"]
    staff_headers = {"Authorization": f"Bearer {staff_token}"}
    profile_one = client.get("/api/hospital/profile", headers=staff_headers)
    assert profile_one.status_code == 200
    invite_one = profile_one.json()["invite_code"]
    assert client.post(
        "/api/auth/register/hospital",
        json={
            "hospital_name": "Duplicate Workspace",
            "email": "northside@example.org",
            "password": "AnotherPassword123!",
        },
    ).status_code == 400

    db = TestingSessionLocal()
    try:
        hospital_user = (
            db.query(User).filter(User.email == "northside@example.org").one()
        )
        assert hospital_user.password_hash != "Northside123!"
        assert verify_password("Northside123!", hospital_user.password_hash)
    finally:
        db.close()

    patient_one = client.post(
        "/api/auth/register",
        json={
            "name": "Northside Patient",
            "email": "northside.patient@example.org",
            "password": "Patient123!",
            "age": 46,
            "condition": "Recovery",
            "discharge_date": "2026-12-01",
            "hospital_invite_code": invite_one,
        },
    )
    assert patient_one.status_code == 201
    patient_headers = {
        "Authorization": f"Bearer {patient_one.json()['access_token']}"
    }
    patient_checkin = client.post(
        "/api/checkins",
        json={
            "reported_mood": "good",
            "fever": True,
            "increased_pain": False,
            "wound_redness_or_discharge": False,
            "unusual_weight_gain_or_swelling": False,
            "medication_adherence": True,
        },
        headers=patient_headers,
    )
    assert patient_checkin.status_code == 201

    hospital_two = client.post(
        "/api/auth/register/hospital",
        json={
            "hospital_name": "Southside Care",
            "email": "southside@example.org",
            "password": "Southside123!",
        },
    )
    assert hospital_two.status_code == 201
    token_two = hospital_two.json()["access_token"]
    headers_two = {"Authorization": f"Bearer {token_two}"}
    invite_two = client.get(
        "/api/hospital/profile", headers=headers_two
    ).json()["invite_code"]
    patient_two = client.post(
        "/api/auth/register",
        json={
            "name": "Southside Patient",
            "email": "southside.patient@example.org",
            "password": "Patient123!",
            "age": 52,
            "condition": "Recovery",
            "discharge_date": "2026-12-01",
            "hospital_invite_code": invite_two,
        },
    )
    assert patient_two.status_code == 201
    patient_two_checkin = client.post(
        "/api/checkins",
        json={
            "reported_mood": "poor",
            "fever": True,
            "increased_pain": True,
            "wound_redness_or_discharge": True,
            "unusual_weight_gain_or_swelling": False,
            "medication_adherence": False,
        },
        headers={
            "Authorization": f"Bearer {patient_two.json()['access_token']}"
        },
    )
    assert patient_two_checkin.status_code == 201
    foreign_flag_id = patient_two_checkin.json()["flags"][0]["id"]

    listing = client.get("/api/hospital/patients", headers=staff_headers)
    assert listing.status_code == 200
    assert [patient["name"] for patient in listing.json()] == ["Northside Patient"]
    dashboard = client.get("/api/hospital/dashboard", headers=staff_headers)
    assert dashboard.status_code == 200
    assert dashboard.json()["total_patients"] == 1
    assert client.get(
        f"/api/patients/{patient_two.json()['patient_id']}", headers=staff_headers
    ).status_code == 404
    assert client.get(
        f"/api/checkins/{patient_two_checkin.json()['id']}",
        headers=staff_headers,
    ).status_code == 404
    assert client.patch(
        f"/api/hospital/flags/{foreign_flag_id}",
        json={"review_note": "Reviewed", "status": "reviewed"},
        headers=staff_headers,
    ).status_code == 404

    reopened_db = TestingSessionLocal()
    try:
        persisted_patient = (
            reopened_db.query(Patient)
            .join(User, Patient.user_id == User.id)
            .filter(User.email == "northside.patient@example.org")
            .first()
        )
        assert persisted_patient is not None
        persisted_checkin = (
            reopened_db.query(CheckIn)
            .filter(CheckIn.id == patient_checkin.json()["id"])
            .first()
        )
        assert persisted_checkin is not None
        assert persisted_checkin.fever is True
        assert persisted_checkin.patient.hospital.name == "Northside Care"
    finally:
        reopened_db.close()


def test_login_invalid_password_rejected():
    """Verify login with wrong password is systematically rejected."""
    res = client.post(
        "/api/auth/login",
        json={"email": "test.patient@example.com", "password": "WrongPassword!"},
    )
    assert res.status_code == 401


def test_protected_endpoint_rejects_unauthorized():
    """Verify protected endpoints return 401 when no token is supplied."""
    res = client.get("/api/patients/me")
    assert res.status_code == 401


def test_checkin_submission_and_symptom_flag_generation():
    """Verify check-in submission persists to DB and triggers symptom safety flags."""
    # Login as patient
    login_res = client.post(
        "/api/auth/login",
        json={"email": "test.patient@example.com", "password": "SecretPassword123!"},
    )
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Submit check-in reporting wound redness and fever
    checkin_payload = {
        "reported_mood": "poor",
        "fever": True,
        "increased_pain": True,
        "wound_redness_or_discharge": True,
        "unusual_weight_gain_or_swelling": False,
        "medication_adherence": True,
        "additional_notes": "Surgical incision is leaking slightly.",
    }
    res = client.post("/api/checkins", json=checkin_payload, headers=headers)
    assert res.status_code == 201
    data = res.json()
    assert data["review_status"] == "flagged"
    assert "urgent_advisory" in data
    assert len(data["flags"]) >= 2  # wound_concern and fever_detected

    flag_types = [f["flag_type"] for f in data["flags"]]
    assert "wound_concern" in flag_types
    assert "fever_detected" in flag_types


def test_privacy_patient_cannot_view_another_patient():
    """Verify patient A cannot view patient B's record (403 Forbidden)."""
    # Register patient B
    client.post(
        "/api/auth/register",
        json={
            "name": "Patient B",
            "email": "patient.b@example.com",
            "password": "Password123!",
            "age": 60,
            "condition": "Total Hip Replacement",
            "discharge_date": "2026-10-20",
            "hospital_invite_code": TEST_HOSPITAL_CODE,
        },
    )

    # Login as Patient A
    login_a = client.post(
        "/api/auth/login",
        json={"email": "test.patient@example.com", "password": "SecretPassword123!"},
    )
    token_a = login_a.json()["access_token"]

    # Attempt to access Patient B's record (ID: 2)
    res = client.get("/api/patients/2", headers={"Authorization": f"Bearer {token_a}"})
    assert res.status_code == 403


def test_hospital_staff_dashboard_and_flag_review():
    """Verify hospital staff can view real metrics and resolve review flags."""
    # Create staff user in test database
    db = TestingSessionLocal()
    from app.security import hash_password
    staff = User(
        email="doctor@hospital.org",
        password_hash=hash_password("Doctor123!"),
        role=UserRole.HOSPITAL_STAFF,
        hospital_id=TEST_HOSPITAL_ID,
    )
    db.add(staff)
    db.commit()
    db.close()

    # Login as hospital staff
    login_res = client.post(
        "/api/auth/login",
        json={"email": "doctor@hospital.org", "password": "Doctor123!"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch dashboard metrics
    dash_res = client.get("/api/hospital/dashboard", headers=headers)
    assert dash_res.status_code == 200
    dash_data = dash_res.json()
    assert dash_data["total_patients"] >= 2
    assert dash_data["checkins_completed"] >= 1
    assert dash_data["pending_flags"] >= 2
    assert "activity_chart" in dash_data
    latest_message = dash_data["recent_checkins"][0]
    assert latest_message["patient_name"] == "Test Patient"
    assert latest_message["patient_code"]
    assert latest_message["original_notes"] == "Surgical incision is leaking slightly."
    assert latest_message["english_translation"] == "Surgical incision is leaking slightly."

    # Review first flag
    flags_res = client.get("/api/hospital/flags", headers=headers)
    assert flags_res.status_code == 200
    flags = flags_res.json()
    assert len(flags) > 0
    flag_to_review = flags[0]

    patch_res = client.patch(
        f"/api/hospital/flags/{flag_to_review['id']}",
        json={
            "review_note": "Doctor reviewed incision image. Prescribed oral augmentin.",
            "status": "reviewed",
        },
        headers=headers,
    )
    assert patch_res.status_code == 200
    updated_flag = patch_res.json()
    assert updated_flag["status"] == "reviewed"
    assert updated_flag["reviewed_by"] == "doctor@hospital.org"
    assert "Doctor reviewed" in updated_flag["review_note"]


def test_ml_readmission_prediction_not_configured():
    """Verify ML readmission endpoint returns transparent 'not_configured' status."""
    payload = {
        "age": 68,
        "condition": "Congestive Heart Failure",
        "days_post_discharge": 4,
        "fever": True,
        "increased_pain": True,
        "wound_redness_or_discharge": False,
        "unusual_weight_gain_or_swelling": True,
        "medication_adherence": False,
    }
    res = client.post("/api/predictions/readmission", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "not_configured"
    assert data["risk_score"] is None
    assert "ml/artifacts" in data["message"]


def test_patient_can_update_daily_reminder_preferences():
    registration = client.post(
        "/api/auth/register",
        json={
            "name": "Reminder Patient",
            "email": "reminder.patient@example.com",
            "password": "Reminder123!",
            "age": 52,
            "condition": "Recovery",
            "discharge_date": "2026-12-01",
            "hospital_invite_code": TEST_HOSPITAL_CODE,
        },
    )
    token = registration.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    initial = client.get("/api/reminders/preferences", headers=headers)
    assert initial.status_code == 200
    assert initial.json()["enabled"] is False
    assert initial.json()["email"] == "reminder.patient@example.com"

    updated = client.put(
        "/api/reminders/preferences",
        json={
            "enabled": True,
            "reminder_time": "08:30",
            "timezone": "Asia/Kolkata",
        },
        headers=headers,
    )
    assert updated.status_code == 200
    assert updated.json()["enabled"] is True
    assert updated.json()["reminder_time"] == "08:30"
    assert updated.json()["timezone"] == "Asia/Kolkata"

    invalid_timezone = client.put(
        "/api/reminders/preferences",
        json={
            "enabled": True,
            "reminder_time": "08:30",
            "timezone": "not-a-timezone",
        },
        headers=headers,
    )
    assert invalid_timezone.status_code == 422
    disabled = client.put(
        "/api/reminders/preferences",
        json={
            "enabled": False,
            "reminder_time": "08:30",
            "timezone": "Asia/Kolkata",
        },
        headers=headers,
    )
    assert disabled.status_code == 200
    assert disabled.json()["enabled"] is False


def test_daily_reminders_are_idempotent_and_skip_completed_checkins(monkeypatch):
    from datetime import datetime, timezone
    from app.services.daily_reminder_service import send_due_daily_reminders

    db = TestingSessionLocal()
    sent = []
    now = datetime(2026, 12, 4, 3, 30, tzinfo=timezone.utc)

    def create_patient(patient_code, email, completed_checkin=False):
        user = User(
            email=email,
            password_hash="test-hash",
            role=UserRole.PATIENT,
        )
        db.add(user)
        db.flush()
        patient = Patient(
            patient_id=patient_code,
            name=patient_code,
            age=40,
            condition="Recovery",
            discharge_date="2026-12-01",
            user_id=user.id,
            hospital_id=TEST_HOSPITAL_ID,
        )
        db.add(patient)
        db.flush()
        db.add(
            ReminderPreference(
                patient_id=patient.id,
                enabled=True,
                reminder_time="09:00",
                timezone="Asia/Kolkata",
            )
        )
        if completed_checkin:
            db.add(
                CheckIn(
                    patient_id=patient.id,
                    submitted_at=datetime(2026, 12, 4, 1, 0),
                    reported_mood="good",
                )
            )
        return patient

    try:
        ready_patient = create_patient("REMINDER-READY", "reminder-ready@example.com")
        completed_patient = create_patient(
            "REMINDER-DONE",
            "reminder-done@example.com",
            completed_checkin=True,
        )
        db.commit()
        monkeypatch.setattr(
            "app.services.daily_reminder_service.send_daily_reminder",
            lambda recipient, name: sent.append((recipient, name)),
        )

        assert send_due_daily_reminders(db, now) == 1
        assert send_due_daily_reminders(db, now) == 0
        assert sent == [("reminder-ready@example.com", "REMINDER-READY")]

        ready_delivery = (
            db.query(ReminderDelivery)
            .filter(ReminderDelivery.patient_id == ready_patient.id)
            .first()
        )
        assert ready_delivery.status == "sent"
        assert ready_delivery.attempts == 1
        assert db.query(ReminderDelivery).filter(
            ReminderDelivery.patient_id == completed_patient.id
        ).count() == 0
    finally:
        db.close()
