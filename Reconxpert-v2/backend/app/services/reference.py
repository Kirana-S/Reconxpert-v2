"""
Reference number matching logic.
Extracted from the POST /upload endpoint in app.py.
"""

import pandas as pd


def perform_reference_matching(
    adam_df: pd.DataFrame,
    stanley_df: pd.DataFrame,
    adam_ref_col: str,
    stanley_ref_col: str,
) -> dict:
    """
    Match reference numbers between two DataFrames.
    Returns a dict with matched/unmatched reference details, or None if
    reference columns are not both provided.
    """
    if not adam_ref_col or not stanley_ref_col:
        return None

    # Get non-empty reference values
    adam_refs = adam_df[
        adam_df[adam_ref_col].notna() & (adam_df[adam_ref_col] != "")
    ].copy()
    stanley_refs = stanley_df[
        stanley_df[stanley_ref_col].notna() & (stanley_df[stanley_ref_col] != "")
    ].copy()

    # Convert reference columns to string for matching
    adam_refs[adam_ref_col] = adam_refs[adam_ref_col].astype(str).str.strip()
    stanley_refs[stanley_ref_col] = stanley_refs[stanley_ref_col].astype(str).str.strip()

    # Get unique reference numbers
    adam_ref_set = set(adam_refs[adam_ref_col].unique())
    stanley_ref_set = set(stanley_refs[stanley_ref_col].unique())

    # Find matched and unmatched references
    matched_refs = adam_ref_set.intersection(stanley_ref_set)
    adam_only_refs = adam_ref_set - stanley_ref_set
    stanley_only_refs = stanley_ref_set - adam_ref_set

    # Get full transaction details for unmatched references
    adam_only_transactions = adam_refs[
        adam_refs[adam_ref_col].isin(adam_only_refs)
    ].fillna("").to_dict(orient="records")
    stanley_only_transactions = stanley_refs[
        stanley_refs[stanley_ref_col].isin(stanley_only_refs)
    ].fillna("").to_dict(orient="records")

    print(f"DEBUG: Adam only transactions count: {len(adam_only_transactions)}")
    print(f"DEBUG: Stanley only transactions count: {len(stanley_only_transactions)}")
    if adam_only_transactions:
        print(f"DEBUG: First Adam transaction: {adam_only_transactions[0]}")
    if stanley_only_transactions:
        print(f"DEBUG: First Stanley transaction: {stanley_only_transactions[0]}")

    # Convert datetime objects to strings
    for tx in adam_only_transactions:
        for key, value in tx.items():
            if hasattr(value, 'isoformat'):
                tx[key] = value.isoformat()

    for tx in stanley_only_transactions:
        for key, value in tx.items():
            if hasattr(value, 'isoformat'):
                tx[key] = value.isoformat()

    result = {
        "adam_reference_column": adam_ref_col,
        "stanley_reference_column": stanley_ref_col,
        "matched_count": len(matched_refs),
        "matched_references": sorted(list(matched_refs)),
        "adam_only_count": len(adam_only_refs),
        "adam_only_references": sorted(list(adam_only_refs)),
        "adam_only_transactions": adam_only_transactions,
        "adam_columns": list(adam_refs.columns),
        "stanley_only_count": len(stanley_only_refs),
        "stanley_only_references": sorted(list(stanley_only_refs)),
        "stanley_only_transactions": stanley_only_transactions,
        "stanley_columns": list(stanley_refs.columns),
        "total_adam_refs": len(adam_ref_set),
        "total_stanley_refs": len(stanley_ref_set)
    }

    print(f"DEBUG: Reference check data keys: {result.keys()}")
    print(f"DEBUG: Adam columns: {result['adam_columns']}")
    print(f"DEBUG: Stanley columns: {result['stanley_columns']}")

    return result
