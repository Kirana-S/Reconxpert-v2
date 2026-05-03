"""
SQLite database configuration and session management.
"""

import os
from sqlmodel import SQLModel, create_engine, Session

# Database file lives in the backend directory
_backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(_backend_dir, "recon.db")
DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(DATABASE_URL, echo=False)


def init_db():
    """Create all database tables."""
    # Import models so SQLModel registers them before create_all
    from . import models  # noqa: F401
    SQLModel.metadata.create_all(engine)


def get_session() -> Session:
    """Create and return a new database session."""
    return Session(engine)
