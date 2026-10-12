"""
database.py - Database connection and session management for CareBridge AI.

Uses SQLAlchemy with SQLite as the default lightweight database.
Reads the connection URL from environment variables, with a fallback
to a local file './carebridge.db'.
"""

import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Locate and load the .env file if it exists in the current directory or backend directory
env_path = Path(__file__).resolve().parent / ".env"
if env_path.exists():
    load_dotenv(dotenv_path=env_path)
else:
    load_dotenv()

# Read the database URL from environment or use local SQLite database file
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./carebridge.db")

# SQLite requires 'check_same_thread: False' to allow multi-threaded access in FastAPI
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

# Create the SQLAlchemy Engine
engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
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
