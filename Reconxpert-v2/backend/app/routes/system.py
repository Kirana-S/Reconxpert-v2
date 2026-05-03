"""
System routes — GET /health, /reset, /sessions, /sessions/{id}/load
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse

from ..state import state
from ..services.persistence import get_all_sessions, load_session_by_id

router = APIRouter()


@router.get("/reset")
def reset_data():
    """
    Reset all reconciliation data. Call this before uploading new files.
    """
    state.reset()
    return {"status": "reset"}


@router.get("/health")
def health_check():
    """
    Health check endpoint.
    """
    return {"status": "ok"}


@router.get("/sessions")
def list_sessions():
    """
    List all past reconciliation sessions stored in the database.
    """
    sessions = get_all_sessions()
    return JSONResponse(content=sessions)


@router.post("/sessions/{session_id}/load")
def load_session(session_id: int):
    """
    Load a specific past session from the database into active memory.
    """
    loaded = load_session_by_id(session_id)
    if not loaded:
        raise HTTPException(status_code=404, detail=f"Session {session_id} not found.")
    return {"status": "loaded", "session_id": session_id}
