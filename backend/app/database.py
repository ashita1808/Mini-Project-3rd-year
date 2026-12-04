"""
database.py - SQLAlchemy engine, session maker, Base, and database initialization.
"""

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

# SQLite multi-threading support
connect_args = (
    {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}
)

database_url = settings.DATABASE_URL
if database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql+psycopg://", 1)
elif database_url.startswith("postgresql://"):
    database_url = database_url.replace(
        "postgresql://", "postgresql+psycopg://", 1
    )

engine = create_engine(
    database_url,
    connect_args=connect_args,
    echo=False,
    pool_pre_ping=True,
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


def init_db():
    """
    Creates all database tables and adds translation fields to existing check-in tables.
    """
    import app.models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    checkin_columns = {
        column["name"] for column in inspect(engine).get_columns("check_ins")
    }
    with engine.begin() as connection:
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
        if added_original_notes:
            connection.execute(
                text(
                    "UPDATE check_ins SET original_notes = additional_notes "
                    "WHERE additional_notes IS NOT NULL"
                )
            )
