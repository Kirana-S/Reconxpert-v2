"""
Insights route — GET /insights
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse

from ..state import state

router = APIRouter()


@router.get("/insights")
def get_insights():
    """
    Get detailed insights about the reconciliation calculation.
    """
    if state.insights_data is None:
        raise HTTPException(status_code=404, detail="No insights available. Please upload files first.")
    return JSONResponse(content=state.insights_data)
