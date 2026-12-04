"""
database.py - Database connection and session management for CareBridge AI.

Uses SQLAlchemy with SQLite as the default lightweight database.
Reads the connection URL from environment variables, with a fallback
to a local file './carebridge.db'.
"""

from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_PATH = Path(__file__).resolve().parent / "carebridge.db"

# Create the SQLAlchemy Engine
engine = create_engine(
    URL.create("sqlite", database=str(DATABASE_PATH)),
    connect_args={"check_same_thread": False},
    echo=False,  # Set to True if SQL query logging is needed during debugging
)

# Session factory for generating database sessions per request
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

# Base class for all ORM models to inherit from
Base = declarative_base()


def get_db():
    """
    FastAPI dependency that yields a database session for each request.
    Guarantees the session is properly closed after the request finishes.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """
    Initializes database tables by creating them if they do not already exist.
    """
    # Import models here to ensure they are registered on the Base metadata
    import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
