"""
SQLModel ORM models for reconciliation data persistence.
"""

from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime


class ReconciliationSession(SQLModel, table=True):
    """Stores metadata and full data for each reconciliation upload session."""

    __tablename__ = "reconciliation_sessions"

    id: Optional[int] = Field(default=None, primary_key=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    adam_filename: str = ""
    stanley_filename: str = ""
    adam_company_name: str = "Company A"
    stanley_company_name: str = "Company B"

    # Column configurations (JSON strings)
    adam_config_json: str = "{}"
    stanley_config_json: str = "{}"

    # Classification rules (JSON strings)
    adam_rules_json: str = "[]"
    stanley_rules_json: str = "[]"

    # Stored DataFrames as JSON (orient="records")
    adam_df_json: str = "[]"
    stanley_df_json: str = "[]"

    # Comparison results as JSON
    comparison_json: str = "[]"

    # Insights blob
    insights_json: str = "{}"

    # Reference check blob (nullable)
    reference_check_json: Optional[str] = None

    status: str = "completed"


class ReconciliationResult(SQLModel, table=True):
    """Individual category results for easier querying."""

    __tablename__ = "reconciliation_results"

    id: Optional[int] = Field(default=None, primary_key=True)
    session_id: int = Field(foreign_key="reconciliation_sessions.id")
    normalized_type: str = ""
    adam_total: float = 0.0
    stanley_total: float = 0.0
    difference: float = 0.0
