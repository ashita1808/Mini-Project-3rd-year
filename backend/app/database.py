"""
database.py - SQLAlchemy engine, session maker, Base, and database initialization.
"""

from datetime import datetime
from pathlib import Path
import secrets
import sqlite3
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import URL
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

settings.DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)

engine = create_engine(
    URL.create("sqlite", database=str(settings.DATABASE_PATH)),
    connect_args={"check_same_thread": False},
    echo=False,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

Base = declarative_base()


def get_db():
    """
    FastAPI dependency yielding a clean database session per request.
    Closes the session after response completion.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _backup_database_before_migration(table_names: set[str]) -> None:
    database_name = engine.url.database
    if not database_name or database_name == ":memory:" or not table_names:
        return

    database_path = Path(database_name)
    if not database_path.exists() or database_path.stat().st_size == 0:
        return

    inspector = inspect(engine)
    needs_migration = not {"hospitals", "users", "patients"}.issubset(table_names)
    if not needs_migration:
        needs_migration = (
            "hospital_id"
            not in {column["name"] for column in inspector.get_columns("users")}
            or "hospital_id"
            not in {column["name"] for column in inspector.get_columns("patients")}
        )
    if "check_ins" in table_names:
        checkin_columns = {
            column["name"] for column in inspector.get_columns("check_ins")
        }
        needs_migration = needs_migration or any(
            name not in checkin_columns
            for name in (
                "original_notes",
                "detected_language",
                "translation_status",
                "translation_error",
            )
        )
    if not needs_migration:
        return

    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    backup_path = database_path.with_name(
        f"{database_path.stem}.backup-{timestamp}{database_path.suffix}"
    )
    suffix = 1
    while backup_path.exists():
        backup_path = database_path.with_name(
            f"{database_path.stem}.backup-{timestamp}-{suffix}{database_path.suffix}"
        )
        suffix += 1

    source = sqlite3.connect(str(database_path))
    backup = sqlite3.connect(str(backup_path))
    try:
        source.backup(backup)
    finally:
        backup.close()
        source.close()


def init_db() -> None:
    """
    Creates missing tables, safely backs up existing databases, and applies additive migrations.
    """
    import app.models  # noqa: F401

    existing_tables = set(inspect(engine).get_table_names())
    _backup_database_before_migration(existing_tables)
    Base.metadata.create_all(bind=engine)

    user_columns = {
        column["name"] for column in inspect(engine).get_columns("users")
    }
    patient_columns = {
        column["name"] for column in inspect(engine).get_columns("patients")
    }
    checkin_columns = {
        column["name"] for column in inspect(engine).get_columns("check_ins")
    }
    with engine.begin() as connection:
        if "hospital_id" not in user_columns:
            connection.execute(
                text("ALTER TABLE users ADD COLUMN hospital_id INTEGER REFERENCES hospitals(id)")
            )
        if "hospital_id" not in patient_columns:
            connection.execute(
                text("ALTER TABLE patients ADD COLUMN hospital_id INTEGER REFERENCES hospitals(id)")
            )

        migrations = {
            "original_notes": "VARCHAR(1000)",
            "detected_language": "VARCHAR(50) NOT NULL DEFAULT 'en'",
            "translation_status": "VARCHAR(20) NOT NULL DEFAULT 'not_required'",
            "translation_error": "VARCHAR(300)",
        }
        added_original_notes = "original_notes" not in checkin_columns
        for column_name, column_definition in migrations.items():
            if column_name not in checkin_columns:
                connection.execute(
                    text(
                        f"ALTER TABLE check_ins ADD COLUMN {column_name} "
                        f"{column_definition}"
                    )
                )

        connection.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_users_hospital_id "
                "ON users (hospital_id)"
            )
        )
        connection.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_patients_hospital_id "
                "ON patients (hospital_id)"
            )
        )

        unassigned_users = connection.execute(
            text("SELECT COUNT(*) FROM users WHERE hospital_id IS NULL")
        ).scalar_one()
        unassigned_patients = connection.execute(
            text("SELECT COUNT(*) FROM patients WHERE hospital_id IS NULL")
        ).scalar_one()
        if unassigned_users or unassigned_patients:
            legacy_hospital = connection.execute(
                text("SELECT id FROM hospitals WHERE name = 'Legacy Records' ORDER BY id LIMIT 1")
            ).scalar_one_or_none()
            if legacy_hospital is None:
                legacy_hospital = connection.execute(
                    text(
                        "INSERT INTO hospitals (name, invite_code, created_at) "
                        "VALUES ('Legacy Records', :invite_code, CURRENT_TIMESTAMP)"
                    ),
                    {"invite_code": secrets.token_hex(8).upper()},
                ).lastrowid
            connection.execute(
                text("UPDATE users SET hospital_id = :hospital_id WHERE hospital_id IS NULL"),
                {"hospital_id": legacy_hospital},
            )
            connection.execute(
                text("UPDATE patients SET hospital_id = :hospital_id WHERE hospital_id IS NULL"),
                {"hospital_id": legacy_hospital},
            )
        if added_original_notes:
            connection.execute(
                text(
                    "UPDATE check_ins SET original_notes = additional_notes "
                    "WHERE additional_notes IS NOT NULL"
                )
            )
