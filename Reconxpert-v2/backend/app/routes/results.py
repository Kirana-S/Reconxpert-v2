"""
Results routes — GET /results, /export, /mismatched-details/{category}, /all-mismatched
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse

from ..state import state
from ..services.export import build_export_excel

router = APIRouter()


@router.get("/mismatched-details/{category}")
def get_mismatched_details(category: str):
    """
    Get detailed transactions for a specific mismatched category.
    """
    if state.adam_df_stored is None or state.stanley_df_stored is None:
        raise HTTPException(status_code=404, detail="No data available. Please upload files first.")

    # Get transactions for this category from both files
    adam_transactions = state.adam_df_stored[state.adam_df_stored["Normalized_Type"] == category].copy()
    stanley_transactions = state.stanley_df_stored[state.stanley_df_stored["Normalized_Type"] == category].copy()

    # Get column config
    adam_config = state.column_config_stored["adam"]
    stanley_config = state.column_config_stored["stanley"]

    # Convert to records, handling NaN values
    adam_records = adam_transactions.fillna("").to_dict(orient="records")
    stanley_records = stanley_transactions.fillna("").to_dict(orient="records")

    # Get totals for this category
    adam_debit_col = adam_config["debitColumn"]
    adam_credit_col = adam_config["creditColumn"]
    stanley_debit_col = stanley_config["debitColumn"]
    stanley_credit_col = stanley_config["creditColumn"]

    adam_total = adam_transactions[adam_debit_col].sum() - adam_transactions[adam_credit_col].sum()
    stanley_total = stanley_transactions[stanley_credit_col].sum() - stanley_transactions[stanley_debit_col].sum()

    return JSONResponse(content={
        "category": category,
        "adam": {
            "transactions": adam_records,
            "count": len(adam_records),
            "total_debit": float(adam_transactions[adam_debit_col].sum()),
            "total_credit": float(adam_transactions[adam_credit_col].sum()),
            "net": float(adam_total),
            "columns": list(adam_transactions.columns)
        },
        "stanley": {
            "transactions": stanley_records,
            "count": len(stanley_records),
            "total_debit": float(stanley_transactions[stanley_debit_col].sum()),
            "total_credit": float(stanley_transactions[stanley_credit_col].sum()),
            "net": float(stanley_total),
            "columns": list(stanley_transactions.columns)
        },
        "difference": float(adam_total - stanley_total)
    })


@router.get("/all-mismatched")
def get_all_mismatched():
    """
    Get all mismatched categories with their transaction details.
    """
    if state.comparison_final is None:
        raise HTTPException(status_code=404, detail="No results available. Please upload files first.")

    # Find mismatched categories (difference > 0.01)
    mismatched = state.comparison_final[abs(state.comparison_final["DIFFERENCE"]) >= 0.01]

    def convert_to_json_serializable(df):
        """Convert DataFrame to JSON-serializable format, converting datetime to string."""
        records = df.fillna("").to_dict(orient="records")
        for record in records:
            for key, value in record.items():
                if hasattr(value, 'isoformat'):
                    record[key] = value.isoformat()
        return records

    result = []
    for _, row in mismatched.iterrows():
        category = row["Normalized_Type"]

        # Get transactions for this category
        adam_transactions = state.adam_df_stored[state.adam_df_stored["Normalized_Type"] == category].copy()
        stanley_transactions = state.stanley_df_stored[state.stanley_df_stored["Normalized_Type"] == category].copy()

        # Get column config
        adam_config = state.column_config_stored["adam"]
        stanley_config = state.column_config_stored["stanley"]

        result.append({
            "category": category,
            "adam_total": float(row["ADAM"]),
            "stanley_total": float(row["STANLEY"]),
            "difference": float(row["DIFFERENCE"]),
            "adam_transaction_count": len(adam_transactions),
            "stanley_transaction_count": len(stanley_transactions),
            "adam_transactions": convert_to_json_serializable(adam_transactions)[:50],
            "stanley_transactions": convert_to_json_serializable(stanley_transactions)[:50],
            "adam_columns": list(adam_transactions.columns),
            "stanley_columns": list(stanley_transactions.columns)
        })

    return JSONResponse(content=result)


@router.get("/results")
def get_results():
    """
    Get the reconciliation results as JSON.
    """
    if state.comparison_final is None:
        raise HTTPException(status_code=404, detail="No results available. Please upload a file first.")
    return JSONResponse(content=state.comparison_final.to_dict(orient="records"))


@router.get("/export")
def export_results():
    """
    Export the reconciliation results as an Excel file.
    """
    if state.comparison_final is None:
        raise HTTPException(status_code=404, detail="No results available. Please upload a file first.")

    output = build_export_excel(
        state.comparison_final,
        state.company_names,
        state.insights_data,
    )

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=reconciliation_results.xlsx"}
    )
