from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
import pandas as pd
from io import BytesIO
import json
from typing import Optional

app = FastAPI(title="Reconciliation API")

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables to store results and insights
comparison_final = None
insights_data = None
# Store original dataframes for detailed view
adam_df_stored = None
stanley_df_stored = None
column_config_stored = None
# Store company names
company_names = {
    "adam": "Company A",
    "stanley": "Company B"
}
# Store reference check results
reference_check_data = None

def classify_with_rules(row, type_column: str, rules: list) -> str:
    """Classify a row based on custom rules."""
    value = str(row[type_column]).strip().upper()
    for rule in rules:
        pattern = rule["pattern"].upper()
        if pattern in value:
            return rule["category"]
    return "UNKNOWN"

# Search for "CB" or "Closing Balance" in all columns
def find_closing_balance(df):
    for col in df.columns:
        if df[col].astype(str).str.contains(r'\b(CB|CLOSING BALANCE)\b', case=False, na=False).any():
            closing_balance_rows = df[df[col].astype(str).str.contains(r'\b(CB|CLOSING BALANCE)\b', case=False, na=False)]
            return closing_balance_rows
    return pd.DataFrame()  # Return empty DataFrame if no match is found

@app.post("/upload")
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
    global comparison_final, insights_data, adam_df_stored, stanley_df_stored, column_config_stored, company_names
    try:
        # Store company names
        company_names["adam"] = adamCompanyName if adamCompanyName else "Company A"
        company_names["stanley"] = stanleyCompanyName if stanleyCompanyName else "Company B"
        
       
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

     
        column_config_stored = {
            "adam": adam_config_dict,
            "stanley": stanley_config_dict
        }

        # Read ADAM file
        adam_data = await adamFile.read()
        adam_df = pd.read_excel(BytesIO(adam_data))
        
        # Read STANLEY file
        stanley_data = await stanleyFile.read()
        stanley_df = pd.read_excel(BytesIO(stanley_data))

        # Validate reference columns if provided
        adam_ref_col = adam_config_dict.get("referenceColumn", "")
        stanley_ref_col = stanley_config_dict.get("referenceColumn", "")
        
        # Check if reference columns exist in the Excel files (only if provided)
        if adam_ref_col and adam_ref_col not in adam_df.columns:
            raise HTTPException(
                status_code=400, 
                detail=f"Reference column '{adam_ref_col}' not found in {company_names['adam']} file. Available columns: {', '.join(adam_df.columns.tolist())}"
            )
        
        if stanley_ref_col and stanley_ref_col not in stanley_df.columns:
            raise HTTPException(
                status_code=400, 
                detail=f"Reference column '{stanley_ref_col}' not found in {company_names['stanley']} file. Available columns: {', '.join(stanley_df.columns.tolist())}"
            )

        # Validate required columns (Type, Debit, Credit) for Company A
        adam_type_col = adam_config_dict.get("typeColumn", "")
        adam_debit_col = adam_config_dict.get("debitColumn", "")
        adam_credit_col = adam_config_dict.get("creditColumn", "")
        
        if not adam_type_col or adam_type_col not in adam_df.columns:
            raise HTTPException(
                status_code=400,
                detail=f"Type column '{adam_type_col}' not found in {company_names['adam']} file. Available columns: {', '.join(adam_df.columns.tolist())}"
            )
        
        if not adam_debit_col or adam_debit_col not in adam_df.columns:
            raise HTTPException(
                status_code=400,
                detail=f"Debit column '{adam_debit_col}' not found in {company_names['adam']} file. Available columns: {', '.join(adam_df.columns.tolist())}"
            )
        
        if not adam_credit_col or adam_credit_col not in adam_df.columns:
            raise HTTPException(
                status_code=400,
                detail=f"Credit column '{adam_credit_col}' not found in {company_names['adam']} file. Available columns: {', '.join(adam_df.columns.tolist())}"
            )

        # Validate required columns (Type, Debit, Credit) for Company B
        stanley_type_col = stanley_config_dict.get("typeColumn", "")
        stanley_debit_col = stanley_config_dict.get("debitColumn", "")
        stanley_credit_col = stanley_config_dict.get("creditColumn", "")
        
        if not stanley_type_col or stanley_type_col not in stanley_df.columns:
            raise HTTPException(
                status_code=400,
                detail=f"Type column '{stanley_type_col}' not found in {company_names['stanley']} file. Available columns: {', '.join(stanley_df.columns.tolist())}"
            )
        
        if not stanley_debit_col or stanley_debit_col not in stanley_df.columns:
            raise HTTPException(
                status_code=400,
                detail=f"Debit column '{stanley_debit_col}' not found in {company_names['stanley']} file. Available columns: {', '.join(stanley_df.columns.tolist())}"
            )
        
        if not stanley_credit_col or stanley_credit_col not in stanley_df.columns:
            raise HTTPException(
                status_code=400,
                detail=f"Credit column '{stanley_credit_col}' not found in {company_names['stanley']} file. Available columns: {', '.join(stanley_df.columns.tolist())}"
            )

        # Store original row counts
        adam_original_count = len(adam_df)
        stanley_original_count = len(stanley_df)

        # Apply classification logic using custom rules (column names already validated above)
        adam_df["Normalized_Type"] = adam_df.apply(
            lambda row: classify_with_rules(row, adam_type_col, adam_rules_list), axis=1
        )
        stanley_df["Normalized_Type"] = stanley_df.apply(
            lambda row: classify_with_rules(row, stanley_type_col, stanley_rules_list), axis=1
        )

        # Store the dataframes with classification for later detailed view
        adam_df_stored = adam_df.copy()
        stanley_df_stored = stanley_df.copy()

        # Get classification breakdown for ADAM
        adam_classification = adam_df.groupby("Normalized_Type").agg({
            adam_debit_col: ["count", "sum"],
            adam_credit_col: ["sum"]
        }).reset_index()
        adam_classification.columns = ["Normalized_Type", "Transaction_Count", "Total_Debit", "Total_Credit"]
        adam_classification["Net_Amount"] = adam_classification["Total_Debit"].fillna(0) - adam_classification["Total_Credit"].fillna(0)

        # Get classification breakdown for STANLEY
        stanley_classification = stanley_df.groupby("Normalized_Type").agg({
            stanley_debit_col: ["count", "sum"],
            stanley_credit_col: ["sum"]
        }).reset_index()
        stanley_classification.columns = ["Normalized_Type", "Transaction_Count", "Total_Debit", "Total_Credit"]
        stanley_classification["Net_Amount"] = stanley_classification["Total_Credit"].fillna(0) - stanley_classification["Total_Debit"].fillna(0)

        # Get unique types from ADAM
        adam_vch_types = adam_df.groupby([adam_type_col, "Normalized_Type"]).size().reset_index(name="Count")
        adam_vch_types = adam_vch_types.rename(columns={adam_type_col: "Vch Type"})
        
        # Get unique types from STANLEY
        stanley_doc_types = stanley_df.groupby([stanley_type_col, "Normalized_Type"]).size().reset_index(name="Count")
        stanley_doc_types = stanley_doc_types.rename(columns={stanley_type_col: "Doc Type"})

        # Aggregate totals for ADAM (Debit - Credit = Net)
        adam_totals = adam_df.groupby("Normalized_Type")[[adam_debit_col, adam_credit_col]].sum().reset_index()
        adam_totals["Total"] = adam_totals[adam_debit_col].fillna(0) - adam_totals[adam_credit_col].fillna(0)

        # Aggregate totals for STANLEY (Credit - Debit = Net)
        stanley_totals = stanley_df.groupby("Normalized_Type")[[stanley_debit_col, stanley_credit_col]].sum().reset_index()
        stanley_totals["Total"] = stanley_totals[stanley_credit_col].fillna(0) - stanley_totals[stanley_debit_col].fillna(0)

        # Merge comparison
        comparison_final = pd.merge(
            adam_totals[["Normalized_Type", "Total"]].rename(columns={"Total": "ADAM"}),
            stanley_totals[["Normalized_Type", "Total"]].rename(columns={"Total": "STANLEY"}),
            on="Normalized_Type",
            how="outer"
        ).fillna(0)

        # Calculate differences
        comparison_final["DIFFERENCE"] = comparison_final["ADAM"] - comparison_final["STANLEY"]

        # Store insights data
        insights_data = {
            "files": {
                "adam": {
                    "filename": adamFile.filename,
                    "company_name": company_names["adam"],
                    "total_rows": adam_original_count,
                    "columns": list(adam_df.columns)
                },
                "stanley": {
                    "filename": stanleyFile.filename,
                    "company_name": company_names["stanley"],
                    "total_rows": stanley_original_count,
                    "columns": list(stanley_df.columns)
                }
            },
            "column_config": {
                "adam": adam_config_dict,
                "stanley": stanley_config_dict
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
                "adam": [{"pattern": r["pattern"], "category": r["category"]} for r in adam_rules_list],
                "stanley": [{"pattern": r["pattern"], "category": r["category"]} for r in stanley_rules_list]
            },
            "calculation_method": {
                "adam": f"Net = {adam_debit_col} - {adam_credit_col}",
                "stanley": f"Net = {stanley_credit_col} - {stanley_debit_col}",
                "difference": "Difference = ADAM Net - STANLEY Net"
            }
        }

        # Perform reference matching if reference columns are provided
        global reference_check_data
        adam_ref_col = adam_config_dict.get("referenceColumn", "")
        stanley_ref_col = stanley_config_dict.get("referenceColumn", "")
        
        # Both columns must be provided for reference matching
        if adam_ref_col and stanley_ref_col:
            # Get non-empty reference values
            adam_refs = adam_df[adam_df[adam_ref_col].notna() & (adam_df[adam_ref_col] != "")].copy()
            stanley_refs = stanley_df[stanley_df[stanley_ref_col].notna() & (stanley_df[stanley_ref_col] != "")].copy()
            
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
            adam_only_transactions = adam_refs[adam_refs[adam_ref_col].isin(adam_only_refs)].fillna("").to_dict(orient="records")
            stanley_only_transactions = stanley_refs[stanley_refs[stanley_ref_col].isin(stanley_only_refs)].fillna("").to_dict(orient="records")
            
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
            
            reference_check_data = {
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
            
            print(f"DEBUG: Reference check data keys: {reference_check_data.keys()}")
            print(f"DEBUG: Adam columns: {reference_check_data['adam_columns']}")
            print(f"DEBUG: Stanley columns: {reference_check_data['stanley_columns']}")
        else:
            reference_check_data = None

        return {"message": "Files processed successfully", "records": len(comparison_final)}

    except KeyError as e:
        raise HTTPException(status_code=400, detail=f"Missing required column: {e}")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error processing files: {e}")

@app.get("/mismatched-details/{category}")
def get_mismatched_details(category: str):
    """
    Get detailed transactions for a specific mismatched category.
    """
    global adam_df_stored, stanley_df_stored, column_config_stored, comparison_final
    
    if adam_df_stored is None or stanley_df_stored is None:
        raise HTTPException(status_code=404, detail="No data available. Please upload files first.")
    
    # Get transactions for this category from both files
    adam_transactions = adam_df_stored[adam_df_stored["Normalized_Type"] == category].copy()
    stanley_transactions = stanley_df_stored[stanley_df_stored["Normalized_Type"] == category].copy()
    
    # Get column config
    adam_config = column_config_stored["adam"]
    stanley_config = column_config_stored["stanley"]
    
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

@app.get("/all-mismatched")
def get_all_mismatched():
    """
    Get all mismatched categories with their transaction details.
    """
    global comparison_final, adam_df_stored, stanley_df_stored, column_config_stored
    
    if comparison_final is None:
        raise HTTPException(status_code=404, detail="No results available. Please upload files first.")
    
    # Find mismatched categories (difference > 0.01)
    mismatched = comparison_final[abs(comparison_final["DIFFERENCE"]) >= 0.01]
    
    def convert_to_json_serializable(df):
        """Convert DataFrame to JSON-serializable format, converting datetime to string."""
        records = df.fillna("").to_dict(orient="records")
        for record in records:
            for key, value in record.items():
                # Convert datetime/pandas Timestamp to string
                if hasattr(value, 'isoformat'):
                    record[key] = value.isoformat()
        return records
    
    result = []
    for _, row in mismatched.iterrows():
        category = row["Normalized_Type"]
        
        # Get transactions for this category
        adam_transactions = adam_df_stored[adam_df_stored["Normalized_Type"] == category].copy()
        stanley_transactions = stanley_df_stored[stanley_df_stored["Normalized_Type"] == category].copy()
        
        # Get column config
        adam_config = column_config_stored["adam"]
        stanley_config = column_config_stored["stanley"]
        
        result.append({
            "category": category,
            "adam_total": float(row["ADAM"]),
            "stanley_total": float(row["STANLEY"]),
            "difference": float(row["DIFFERENCE"]),
            "adam_transaction_count": len(adam_transactions),
            "stanley_transaction_count": len(stanley_transactions),
            "adam_transactions": convert_to_json_serializable(adam_transactions)[:50],  # Limit to 50 rows
            "stanley_transactions": convert_to_json_serializable(stanley_transactions)[:50],
            "adam_columns": list(adam_transactions.columns),
            "stanley_columns": list(stanley_transactions.columns)
        })
    
    return JSONResponse(content=result)

@app.get("/insights")
def get_insights():
    """
    Get detailed insights about the reconciliation calculation.
    """
    global insights_data
    if insights_data is None:
        raise HTTPException(status_code=404, detail="No insights available. Please upload files first.")
    return JSONResponse(content=insights_data)

@app.get("/reference-check")
def get_reference_check():
    """
    Get reference number matching results.
    """
    global reference_check_data, company_names
    if reference_check_data is None:
        return JSONResponse(content={
            "available": False,
            "message": "Reference check not available. Please configure reference columns in both files."
        })
    
    # Add company names to the response
    result = reference_check_data.copy()
    result["company_names"] = company_names
    result["available"] = True
    
    return JSONResponse(content=result)

@app.get("/results")
def get_results():
    """
    Get the reconciliation results as JSON.
    """
    global comparison_final
    if comparison_final is None:
        raise HTTPException(status_code=404, detail="No results available. Please upload a file first.")
    return JSONResponse(content=comparison_final.to_dict(orient="records"))

@app.get("/export")
def export_results():
    """
    Export the reconciliation results as an Excel file.
    """
    global comparison_final
    if comparison_final is None:
        raise HTTPException(status_code=404, detail="No results available. Please upload a file first.")
    
    # Create an Excel file in memory
    output = BytesIO()
    with pd.ExcelWriter(output, engine="xlsxwriter") as writer:
        # Summary sheet with company names and reconciliation statement
        workbook = writer.book
        # Add a dedicated Summary worksheet
        summary_ws = workbook.add_worksheet("Summary")
        writer.sheets["Summary"] = summary_ws

        # Formats
        title_fmt = workbook.add_format({"bold": True, "font_size": 14})
        label_fmt = workbook.add_format({"bold": True})
        currency_fmt = workbook.add_format({"num_format": "#,##0.00"})

        # Company names from globals
        adam_name = company_names.get("adam", "Company A")
        stanley_name = company_names.get("stanley", "Company B")

        # Totals (prefer insights if available)
        if insights_data and "adam_totals" in insights_data and "stanley_totals" in insights_data:
            adam_net = insights_data["adam_totals"]["net"]
            stanley_net = insights_data["stanley_totals"]["net"]
        else:
            adam_net = float(comparison_final["ADAM"].sum())
            stanley_net = float(comparison_final["STANLEY"].sum())

        difference = adam_net - stanley_net

        # Write summary content
        summary_ws.merge_range("A1:C1", "Reconciliation Summary", title_fmt)
        summary_ws.write("A2", f"Company (1): {adam_name}", label_fmt)
        summary_ws.write("A3", f"Company (2): {stanley_name}", label_fmt)
        summary_ws.write("A5", f"{adam_name} Net Total:", label_fmt)
        summary_ws.write_number("B5", adam_net, currency_fmt)
        summary_ws.write("A6", f"{stanley_name} Net Total:", label_fmt)
        summary_ws.write_number("B6", stanley_net, currency_fmt)
        summary_ws.write("A7", f"Difference ({adam_name} - {stanley_name}):", label_fmt)
        summary_ws.write_number("B7", difference, currency_fmt)

        # Update comparison dataframe column names with company names
        comparison_export = comparison_final.copy()
        comparison_export = comparison_export.rename(columns={
            "ADAM": adam_name,
            "STANLEY": stanley_name,
            "DIFFERENCE": f"Difference ({adam_name} - {stanley_name})"
        })

        # Write the detailed reconciliation table to its own sheet
        comparison_export.to_excel(writer, index=False, sheet_name="Reconciliation Results", startrow=1)

        # Adjust columns width on results sheet
        res_ws = writer.sheets["Reconciliation Results"]
        for idx, col in enumerate(comparison_export.columns):
            # set a default width; numeric columns slightly narrower
            width = 20 if comparison_export[col].dtype == object else 18
            res_ws.set_column(idx, idx, width)

    output.seek(0)  # Reset the pointer to the beginning of the stream

    # Return the Excel file as a streaming response
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=reconciliation_results.xlsx"}
    )

@app.get("/reset")
def reset_data():
    """
    Reset all reconciliation data. Call this before uploading new files.
    """
    global comparison_final, insights_data, adam_df_stored, stanley_df_stored, column_config_stored, company_names, reference_check_data
    comparison_final = None
    insights_data = None
    adam_df_stored = None
    stanley_df_stored = None
    column_config_stored = None
    company_names = {"adam": "Company A", "stanley": "Company B"}
    reference_check_data = None
    return {"status": "reset"}

@app.get("/health")
def health_check():
    """
    Health check endpoint.
    """
    return {"status": "ok"}