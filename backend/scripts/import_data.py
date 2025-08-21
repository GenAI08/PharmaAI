# Load external data
import pandas as pd

def import_clinical_data(path: str):
    df = pd.read_excel(path)
    print("Imported data shape:", df.shape)
    return df

if __name__ == "__main__":
    import_clinical_data("uploaded_files/sample.xlsx")
