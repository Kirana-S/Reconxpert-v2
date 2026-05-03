"""
Persistence service for saving/loading reconciliation data to/from SQLite.
"""

import json
import pandas as pd
from sqlmodel import select

from ..database import get_session
from ..models import ReconciliationSession, ReconciliationResult
from ..state import state


def _serialize_df(df: pd.DataFrame) -> str:
    """Serialize a DataFrame to JSON string, handling datetime columns."""
    return df.to_json(orient="records", date_format="iso", default_handler=str)


def _deserialize_df(json_str: str) -> pd.DataFrame:
    """Deserialize a JSON string back to a DataFrame."""
    if not json_str or json_str in ("[]", "null"):
        return None
    return pd.DataFrame(json.loads(json_str))


def save_session(
    adam_filename: str,
    stanley_filename: str,
    company_names: dict,
    adam_config: dict,
    stanley_config: dict,
    adam_rules: list,
    stanley_rules: list,
    adam_df: pd.DataFrame,
    stanley_df: pd.DataFrame,
    comparison_final: pd.DataFrame,
    insights_data: dict,
    reference_check_data: dict = None,
) -> int:
    """
    Persist the complete reconciliation session to the database.
    Returns the session ID.
    """
    session_record = ReconciliationSession(
        adam_filename=adam_filename,
        stanley_filename=stanley_filename,
        adam_company_name=company_names.get("adam", "Company A"),
        stanley_company_name=company_names.get("stanley", "Company B"),
        adam_config_json=json.dumps(adam_config),
        stanley_config_json=json.dumps(stanley_config),
        adam_rules_json=json.dumps(adam_rules),
        stanley_rules_json=json.dumps(stanley_rules),
        adam_df_json=_serialize_df(adam_df),
        stanley_df_json=_serialize_df(stanley_df),
        comparison_json=_serialize_df(comparison_final),
        insights_json=json.dumps(insights_data, default=str),
        reference_check_json=json.dumps(reference_check_data, default=str) if reference_check_data else None,
        status="completed",
    )

    with get_session() as db:
        db.add(session_record)
        db.flush()
        session_id = session_record.id

        # Also save individual results for easier querying
        for _, row in comparison_final.iterrows():
            result = ReconciliationResult(
                session_id=session_id,
                normalized_type=row["Normalized_Type"],
                adam_total=float(row["ADAM"]),
                stanley_total=float(row["STANLEY"]),
                difference=float(row["DIFFERENCE"]),
            )
            db.add(result)

        db.commit()

    return session_id


def load_latest_session() -> bool:
    """
    Load the latest reconciliation session from the database into in-memory state.
    Returns True if a session was loaded, False otherwise.
    """
    with get_session() as db:
        stmt = (
            select(ReconciliationSession)
            .order_by(ReconciliationSession.id.desc())
            .limit(1)
        )
        session_record = db.exec(stmt).first()

        if session_record is None:
            return False

        # Restore in-memory state
        state.company_names = {
            "adam": session_record.adam_company_name,
            "stanley": session_record.stanley_company_name,
        }
        state.column_config_stored = {
            "adam": json.loads(session_record.adam_config_json),
            "stanley": json.loads(session_record.stanley_config_json),
        }
        state.adam_df_stored = _deserialize_df(session_record.adam_df_json)
        state.stanley_df_stored = _deserialize_df(session_record.stanley_df_json)

        comparison_data = json.loads(session_record.comparison_json)
        state.comparison_final = pd.DataFrame(comparison_data) if comparison_data else None

        state.insights_data = json.loads(session_record.insights_json)

        if session_record.reference_check_json:
            state.reference_check_data = json.loads(session_record.reference_check_json)
        else:
            state.reference_check_data = None

        return True


def get_all_sessions() -> list:
    """Get a summary list of all reconciliation sessions."""
    with get_session() as db:
        stmt = (
            select(ReconciliationSession)
            .order_by(ReconciliationSession.id.desc())
        )
        sessions = db.exec(stmt).all()
        return [
            {
                "id": s.id,
                "created_at": s.created_at.isoformat() if s.created_at else None,
                "adam_filename": s.adam_filename,
                "stanley_filename": s.stanley_filename,
                "adam_company_name": s.adam_company_name,
                "stanley_company_name": s.stanley_company_name,
                "status": s.status,
            }
            for s in sessions
        ]


def load_session_by_id(session_id: int) -> bool:
    """
    Load a specific reconciliation session by ID into in-memory state.
    Returns True if found and loaded, False otherwise.
    """
    with get_session() as db:
        session_record = db.get(ReconciliationSession, session_id)
        if session_record is None:
            return False

        state.company_names = {
            "adam": session_record.adam_company_name,
            "stanley": session_record.stanley_company_name,
        }
        state.column_config_stored = {
            "adam": json.loads(session_record.adam_config_json),
            "stanley": json.loads(session_record.stanley_config_json),
        }
        state.adam_df_stored = _deserialize_df(session_record.adam_df_json)
        state.stanley_df_stored = _deserialize_df(session_record.stanley_df_json)

        comparison_data = json.loads(session_record.comparison_json)
        state.comparison_final = pd.DataFrame(comparison_data) if comparison_data else None

        state.insights_data = json.loads(session_record.insights_json)

        if session_record.reference_check_json:
            state.reference_check_data = json.loads(session_record.reference_check_json)
        else:
            state.reference_check_data = None

        return True
