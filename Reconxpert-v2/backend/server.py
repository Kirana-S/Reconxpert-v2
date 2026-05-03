"""
Backward-compatible entry point.

This file re-exports the FastAPI app from the new modular structure so that
existing commands like `uvicorn app:app --reload` continue to work.
"""

from app.main import app  # noqa: F401