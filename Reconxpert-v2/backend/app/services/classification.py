"""
Classification logic for transaction categorization.
Extracted from the original app.py helper functions.
"""

import pandas as pd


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
