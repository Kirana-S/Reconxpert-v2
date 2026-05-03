"""
Excel export logic for reconciliation results.
Extracted from the GET /export endpoint in app.py.
"""

import pandas as pd
from io import BytesIO


def build_export_excel(
    comparison_final: pd.DataFrame,
    company_names: dict,
    insights_data: dict = None,
) -> BytesIO:
    """
    Build an Excel file with reconciliation results.
    Returns a BytesIO buffer ready for streaming.
    """
    output = BytesIO()

    with pd.ExcelWriter(output, engine="xlsxwriter") as writer:
        workbook = writer.book

        # Add a dedicated Summary worksheet
        summary_ws = workbook.add_worksheet("Summary")
        writer.sheets["Summary"] = summary_ws

        # Formats
        title_fmt = workbook.add_format({"bold": True, "font_size": 14})
        label_fmt = workbook.add_format({"bold": True})
        currency_fmt = workbook.add_format({"num_format": "#,##0.00"})

        # Company names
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
        comparison_export.to_excel(
            writer, index=False, sheet_name="Reconciliation Results", startrow=1
        )

        # Adjust columns width on results sheet
        res_ws = writer.sheets["Reconciliation Results"]
        for idx, col in enumerate(comparison_export.columns):
            width = 20 if comparison_export[col].dtype == object else 18
            res_ws.set_column(idx, idx, width)

    output.seek(0)
    return output
