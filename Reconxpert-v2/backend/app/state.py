"""
In-memory state management for the reconciliation application.
Replaces the global variables from the original single-file app.
"""

import pandas as pd
from typing import Optional, Dict, Any


class AppState:
    """Centralized in-memory state for reconciliation data."""

    def __init__(self):
        self.reset()

    def reset(self):
        """Reset all state to initial values."""
        self.comparison_final: Optional[pd.DataFrame] = None
        self.insights_data: Optional[Dict[str, Any]] = None
        self.adam_df_stored: Optional[pd.DataFrame] = None
        self.stanley_df_stored: Optional[pd.DataFrame] = None
        self.column_config_stored: Optional[Dict[str, Any]] = None
        self.company_names: Dict[str, str] = {
            "adam": "Company A",
            "stanley": "Company B",
        }
        self.reference_check_data: Optional[Dict[str, Any]] = None


# Singleton instance used across the application
state = AppState()
