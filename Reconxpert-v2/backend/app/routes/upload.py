"""
Upload route — POST /upload
Handles file upload and reconciliation processing.
"""

import json
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException

from ..state import state
from ..services.reconciliation import (
    read_excel_file,
    validate_columns,
    classify_dataframe,
    compute_classification_breakdown,
    compute_type_groups,
    compute_totals_and_merge,
    build_insights,
)
from ..services.reference import perform_reference_matching
from ..services.persistence import save_session

router = APIRouter()


@router.post("/upload")
async def upload_excel(
    adamFile: UploadFile = File(...),
    stanleyFile: UploadFile = File(...),
    adamCompanyName: Optional[str] = Form(None),
    stanleyCompanyName: Optional[str] = Form(None),
    adamRules: Optional[str] = Form(None),
    stanleyRules: Optional[str] = Form(None),
    adamConfig: Optional[str] = Form(None),
    stanleyConfig: Optional[str] = Form(None)
):
    """
    Upload two separate Excel files for reconciliation with custom classification rules.
    """
    try:
        # Store company names
        state.company_names["adam"] = adamCompanyName if adamCompanyName else "Company A"
        state.company_names["stanley"] = stanleyCompanyName if stanleyCompanyName else "Company B"

        # Parse rules
        adam_rules_list = json.loads(adamRules) if adamRules else [
            {"pattern": "INV BGL - SPARES", "category": "INVOICE"},
            {"pattern": "INV BGL - SERVICE", "category": "INVOICE"},
            {"pattern": "INV-BGL - SPS/SER", "category": "INVOICE"},
            {"pattern": "INV-BGL -SPS/SER", "category": "INVOICE"},
            {"pattern": "RECEIPT - BGL", "category": "PAYMENT"},
            {"pattern": "JOURNAL", "category": "JOURNAL"},
            {"pattern": "CREDIT NOTE - BGL", "category": "CREDIT NOTE"},
            {"pattern": "TDS", "category": "TDS"},
        ]

        stanley_rules_list = json.loads(stanleyRules) if stanleyRules else [
            {"pattern": "PU", "category": "INVOICE"},
            {"pattern": "BT", "category": "PAYMENT"},
            {"pattern": "JOURNAL", "category": "JOURNAL"},
            {"pattern": "CN", "category": "CREDIT NOTE"},
            {"pattern": "DN", "category": "DEBIT NOTE"},
            {"pattern": "TDS", "category": "TDS"},
        ]

        # Parse configs
        adam_config_dict = json.loads(adamConfig) if adamConfig else {
            "typeColumn": "Vch Type",
            "debitColumn": "Debit",
            "creditColumn": "Credit",
            "referenceColumn": ""
        }

        stanley_config_dict = json.loads(stanleyConfig) if stanleyConfig else {
            "typeColumn": "Doc Type",
            "debitColumn": "Debitt",
            "creditColumn": "Credit",
            "referenceColumn": ""
        }

        # Store column config
        state.column_config_stored = {
            "adam": adam_config_dict,
            "stanley": stanley_config_dict
        }

        # Read Excel files
        adam_df = await read_excel_file(adamFile)
        stanley_df = await read_excel_file(stanleyFile)

        # Validate columns
        validate_columns(adam_df, adam_config_dict, state.company_names["adam"])
        validate_columns(stanley_df, stanley_config_dict, state.company_names["stanley"])

        # Store original row counts
        adam_original_count = len(adam_df)
        stanley_original_count = len(stanley_df)

        # Get column names from config
        adam_type_col = adam_config_dict["typeColumn"]
        adam_debit_col = adam_config_dict["debitColumn"]
        adam_credit_col = adam_config_dict["creditColumn"]
        stanley_type_col = stanley_config_dict["typeColumn"]
        stanley_debit_col = stanley_config_dict["debitColumn"]
        stanley_credit_col = stanley_config_dict["creditColumn"]

        # Apply classification
        adam_df = classify_dataframe(adam_df, adam_type_col, adam_rules_list)
        stanley_df = classify_dataframe(stanley_df, stanley_type_col, stanley_rules_list)

        # Store DataFrames
        state.adam_df_stored = adam_df.copy()
        state.stanley_df_stored = stanley_df.copy()

        # Compute classification breakdowns
        adam_classification = compute_classification_breakdown(
            adam_df, adam_debit_col, adam_credit_col, is_stanley=False
        )
        stanley_classification = compute_classification_breakdown(
            stanley_df, stanley_debit_col, stanley_credit_col, is_stanley=True
        )

        # Compute type groups
        adam_vch_types = compute_type_groups(adam_df, adam_type_col, "Vch Type")
        stanley_doc_types = compute_type_groups(stanley_df, stanley_type_col, "Doc Type")

        # Compute totals and merge comparison
        state.comparison_final = compute_totals_and_merge(
            adam_df, stanley_df,
            adam_debit_col, adam_credit_col,
            stanley_debit_col, stanley_credit_col,
        )

        # Build insights
        state.insights_data = build_insights(
            adam_df, stanley_df,
            adamFile, stanleyFile,
            adam_original_count, stanley_original_count,
            adam_config_dict, stanley_config_dict,
            adam_rules_list, stanley_rules_list,
            state.company_names,
            adam_classification, stanley_classification,
            adam_vch_types, stanley_doc_types,
        )

        # Perform reference matching
        adam_ref_col = adam_config_dict.get("referenceColumn", "")
        stanley_ref_col = stanley_config_dict.get("referenceColumn", "")
        state.reference_check_data = perform_reference_matching(
            adam_df, stanley_df, adam_ref_col, stanley_ref_col
        )

        # Persist to SQLite database
        try:
            save_session(
                adam_filename=adamFile.filename,
                stanley_filename=stanleyFile.filename,
                company_names=state.company_names,
                adam_config=adam_config_dict,
                stanley_config=stanley_config_dict,
                adam_rules=adam_rules_list,
                stanley_rules=stanley_rules_list,
                adam_df=adam_df,
                stanley_df=stanley_df,
                comparison_final=state.comparison_final,
                insights_data=state.insights_data,
                reference_check_data=state.reference_check_data,
            )
        except Exception as e:
            # Log but don't fail the request if DB persistence fails
            print(f"WARNING: Failed to persist session to database: {e}")

        return {"message": "Files processed successfully", "records": len(state.comparison_final)}

    except KeyError as e:
        raise HTTPException(status_code=400, detail=f"Missing required column: {e}")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error processing files: {e}")
