"""
Reference check route — GET /reference-check
"""

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from ..state import state

router = APIRouter()


@router.get("/reference-check")
def get_reference_check():
    """
    Get reference number matching results.
    """
    if state.reference_check_data is None:
        return JSONResponse(content={
            "available": False,
            "message": "Reference check not available. Please configure reference columns in both files."
        })

    # Add company names to the response
    result = state.reference_check_data.copy()
    result["company_names"] = state.company_names
    result["available"] = True

    return JSONResponse(content=result)
