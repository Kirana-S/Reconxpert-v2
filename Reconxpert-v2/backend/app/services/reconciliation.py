"""
Core reconciliation processing logic.
Extracted from the POST /upload endpoint in app.py.
"""

import pandas as pd
from io import BytesIO
from fastapi import UploadFile, HTTPException
from .classification import classify_with_rules


async def read_excel_file(file: UploadFile) -> pd.DataFrame:
    """Read an uploaded Excel file into a pandas DataFrame."""
    data = await file.read()
    return pd.read_excel(BytesIO(data))


def validate_columns(df: pd.DataFrame, config: dict, company_name: str):
    """
    Validate that required columns (type, debit, credit) and optional
    reference column exist in the DataFrame. Raises HTTPException on failure.
    """
    # Validate reference column if provided
    ref_col = config.get("referenceColumn", "")
    if ref_col and ref_col not in df.columns:
        raise HTTPException(
            status_code=400,
            detail=f"Reference column '{ref_col}' not found in {company_name} file. "
                   f"Available columns: {', '.join(df.columns.tolist())}"
        )

    # Validate required columns
    for col_key, col_label in [
        ("typeColumn", "Type"),
        ("debitColumn", "Debit"),
        ("creditColumn", "Credit"),
    ]:
        col_name = config.get(col_key, "")
        if not col_name or col_name not in df.columns:
            raise HTTPException(
                status_code=400,
                detail=f"{col_label} column '{col_name}' not found in {company_name} file. "
                       f"Available columns: {', '.join(df.columns.tolist())}"
            )


def classify_dataframe(df: pd.DataFrame, type_col: str, rules: list) -> pd.DataFrame:
    """Apply classification rules to add Normalized_Type column."""
    df["Normalized_Type"] = df.apply(
        lambda row: classify_with_rules(row, type_col, rules), axis=1
    )
    return df


def compute_classification_breakdown(
    df: pd.DataFrame, debit_col: str, credit_col: str, is_stanley: bool = False
) -> pd.DataFrame:
    """Compute per-category classification breakdown."""
    classification = df.groupby("Normalized_Type").agg({
        debit_col: ["count", "sum"],
        credit_col: ["sum"]
    }).reset_index()
    classification.columns = [
        "Normalized_Type", "Transaction_Count", "Total_Debit", "Total_Credit"
    ]
    if is_stanley:
        classification["Net_Amount"] = (
            classification["Total_Credit"].fillna(0) - classification["Total_Debit"].fillna(0)
        )
    else:
        classification["Net_Amount"] = (
            classification["Total_Debit"].fillna(0) - classification["Total_Credit"].fillna(0)
        )
    return classification


def compute_type_groups(df: pd.DataFrame, type_col: str, output_name: str) -> pd.DataFrame:
    """Get unique type groupings with counts."""
    types = df.groupby([type_col, "Normalized_Type"]).size().reset_index(name="Count")
    types = types.rename(columns={type_col: output_name})
    return types


def compute_totals_and_merge(
    adam_df: pd.DataFrame, stanley_df: pd.DataFrame,
    adam_debit_col: str, adam_credit_col: str,
    stanley_debit_col: str, stanley_credit_col: str,
) -> pd.DataFrame:
    """Aggregate totals per category and merge into comparison DataFrame."""
    # ADAM totals: Debit - Credit
    adam_totals = adam_df.groupby("Normalized_Type")[
        [adam_debit_col, adam_credit_col]
    ].sum().reset_index()
    adam_totals["Total"] = (
        adam_totals[adam_debit_col].fillna(0) - adam_totals[adam_credit_col].fillna(0)
    )

    # STANLEY totals: Credit - Debit
    stanley_totals = stanley_df.groupby("Normalized_Type")[
        [stanley_debit_col, stanley_credit_col]
    ].sum().reset_index()
    stanley_totals["Total"] = (
        stanley_totals[stanley_credit_col].fillna(0) - stanley_totals[stanley_debit_col].fillna(0)
    )

    # Merge
    comparison = pd.merge(
        adam_totals[["Normalized_Type", "Total"]].rename(columns={"Total": "ADAM"}),
        stanley_totals[["Normalized_Type", "Total"]].rename(columns={"Total": "STANLEY"}),
        on="Normalized_Type",
        how="outer"
    ).fillna(0)
    comparison["DIFFERENCE"] = comparison["ADAM"] - comparison["STANLEY"]

    return comparison


def build_insights(
    adam_df: pd.DataFrame, stanley_df: pd.DataFrame,
    adam_file: UploadFile, stanley_file: UploadFile,
    adam_original_count: int, stanley_original_count: int,
    adam_config: dict, stanley_config: dict,
    adam_rules: list, stanley_rules: list,
    company_names: dict,
    adam_classification: pd.DataFrame, stanley_classification: pd.DataFrame,
    adam_vch_types: pd.DataFrame, stanley_doc_types: pd.DataFrame,
) -> dict:
    """Build the insights data dictionary."""
    adam_debit_col = adam_config["debitColumn"]
    adam_credit_col = adam_config["creditColumn"]
    stanley_debit_col = stanley_config["debitColumn"]
    stanley_credit_col = stanley_config["creditColumn"]

    return {
        "files": {
            "adam": {
                "filename": adam_file.filename,
                "company_name": company_names["adam"],
                "total_rows": adam_original_count,
                "columns": list(adam_df.columns)
            },
            "stanley": {
                "filename": stanley_file.filename,
                "company_name": company_names["stanley"],
                "total_rows": stanley_original_count,
                "columns": list(stanley_df.columns)
            }
        },
        "column_config": {
            "adam": adam_config,
            "stanley": stanley_config
        },
        "adam_classification": adam_classification.to_dict(orient="records"),
        "stanley_classification": stanley_classification.to_dict(orient="records"),
        "adam_vch_types": adam_vch_types.to_dict(orient="records"),
        "stanley_doc_types": stanley_doc_types.to_dict(orient="records"),
        "adam_totals": {
            "total_debit": float(adam_df[adam_debit_col].sum()),
            "total_credit": float(adam_df[adam_credit_col].sum()),
            "net": float(adam_df[adam_debit_col].sum() - adam_df[adam_credit_col].sum())
        },
        "stanley_totals": {
            "total_debit": float(stanley_df[stanley_debit_col].sum()),
            "total_credit": float(stanley_df[stanley_credit_col].sum()),
            "net": float(stanley_df[stanley_credit_col].sum() - stanley_df[stanley_debit_col].sum())
        },
        "classification_rules": {
            "adam": [{"pattern": r["pattern"], "category": r["category"]} for r in adam_rules],
            "stanley": [{"pattern": r["pattern"], "category": r["category"]} for r in stanley_rules]
        },
        "calculation_method": {
            "adam": f"Net = {adam_debit_col} - {adam_credit_col}",
            "stanley": f"Net = {stanley_credit_col} - {stanley_debit_col}",
            "difference": "Difference = ADAM Net - STANLEY Net"
        }
    }
