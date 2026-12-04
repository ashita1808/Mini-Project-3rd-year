from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import URL
from sqlalchemy.orm import sessionmaker

from app import database
from app.models import CheckIn, Hospital, Patient, User


def test_init_db_preserves_legacy_records_and_creates_backup(tmp_path, monkeypatch):
    database_path = tmp_path / "carebridge.db"
    engine = create_engine(
        URL.create("sqlite", database=str(database_path)),
        connect_args={"check_same_thread": False},
    )
    with engine.begin() as connection:
        connection.execute(
            text(
                "CREATE TABLE users ("
                "id INTEGER PRIMARY KEY, email VARCHAR(255) NOT NULL UNIQUE, "
                "password_hash VARCHAR(255) NOT NULL, role VARCHAR(50) NOT NULL, "
                "created_at DATETIME NOT NULL)"
            )
        )
        connection.execute(
            text(
                "CREATE TABLE patients ("
                "id INTEGER PRIMARY KEY, patient_id VARCHAR(50) NOT NULL UNIQUE, "
                "name VARCHAR(100) NOT NULL, age INTEGER NOT NULL, contact VARCHAR(50), "
                "condition VARCHAR(200) NOT NULL, discharge_date VARCHAR(50) NOT NULL, "
                "created_at DATETIME NOT NULL, user_id INTEGER UNIQUE)"
            )
        )
        connection.execute(
            text(
                "CREATE TABLE check_ins ("
                "id INTEGER PRIMARY KEY, patient_id INTEGER NOT NULL, "
                "reported_mood VARCHAR(50) NOT NULL DEFAULT 'good', "
                "fever BOOLEAN NOT NULL DEFAULT 0, "
                "increased_pain BOOLEAN NOT NULL DEFAULT 0, "
                "wound_redness_or_discharge BOOLEAN NOT NULL DEFAULT 0, "
                "unusual_weight_gain_or_swelling BOOLEAN NOT NULL DEFAULT 0, "
                "medication_adherence BOOLEAN NOT NULL DEFAULT 1, "
                "additional_notes VARCHAR(1000), submitted_at DATETIME NOT NULL, "
                "review_status VARCHAR(50) NOT NULL DEFAULT 'normal')"
            )
        )
        connection.execute(
            text(
                "INSERT INTO users (id, email, password_hash, role, created_at) "
                "VALUES (1, 'legacy@example.org', 'hashed', 'HOSPITAL_STAFF', "
                "'2025-01-01 00:00:00')"
            )
        )
        connection.execute(
            text(
                "INSERT INTO patients (id, patient_id, name, age, condition, "
                "discharge_date, created_at, user_id) VALUES "
                "(1, 'PAT-LEGACY', 'Legacy Patient', 50, 'Recovery', "
                "'2025-01-01', '2025-01-01 00:00:00', 1)"
            )
        )
        connection.execute(
            text(
                "INSERT INTO check_ins (id, patient_id, additional_notes, submitted_at) "
                "VALUES (1, 1, 'historical note', '2025-01-02 00:00:00')"
            )
        )

    monkeypatch.setattr(database, "engine", engine)

    database.init_db()

    session = sessionmaker(bind=engine)()
    try:
        user = session.query(User).filter(User.id == 1).one()
        patient = session.query(Patient).filter(Patient.id == 1).one()
        checkin = session.query(CheckIn).filter(CheckIn.id == 1).one()
        hospital = session.query(Hospital).filter(Hospital.id == user.hospital_id).one()
        assert hospital.name == "Legacy Records"
        assert patient.hospital_id == hospital.id
        assert checkin.additional_notes == "historical note"
        assert checkin.original_notes == "historical note"
    finally:
        session.close()

    assert "hospital_id" in {
        column["name"] for column in inspect(engine).get_columns("patients")
    }
    backups = list(tmp_path.glob("carebridge.backup-*.db"))
    assert len(backups) == 1

    database.init_db()
    assert len(list(tmp_path.glob("carebridge.backup-*.db"))) == 1
    engine.dispose()
