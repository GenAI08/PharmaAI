# File validation and ingestion
import pandas as pd
import os
from app.core.logger import logger

def handle_upload(file_path: str) -> pd.DataFrame:
    ext = os.path.splitext(file_path)[-1].lower()
    if ext not in [".xls", ".xlsx", ".csv"]:
        raise ValueError("Unsupported file type")

    if ext == ".csv":
        df = pd.read_csv(file_path)
    else:
        df = pd.read_excel(file_path)

    logger.info(f"File {file_path} loaded. Shape: {df.shape}")
    return df

import pandas as pd
from typing import Tuple

def read_excel_file(file_path: str) -> Tuple[pd.DataFrame, list, Tuple[int, int]]:
    """
    Reads and parses an Excel file, auto-detecting headers.
    Returns cleaned dataframe, list of column names, and shape.
    """
    try:
        # Try different header rows to auto-detect
        for header_row in [0, 1, 2]:
            df = pd.read_excel(file_path, engine="xlrd", header=header_row)
            if df.columns.str.contains("Unnamed").sum() < len(df.columns):  # at least one named column
                break

        df.dropna(how="all", axis=1, inplace=True)  # Drop empty columns
        df.dropna(how="all", axis=0, inplace=True)  # Drop empty rows
        df.columns = [str(col).strip() for col in df.columns]

        return df, list(df.columns), df.shape

    except Exception as e:
        raise RuntimeError(f"Failed to read Excel file: {e}")