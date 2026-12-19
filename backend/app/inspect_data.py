
from pathlib import Path
import pandas as pd

DATA_DIR = Path(__file__).resolve().parent.parent / "data" / "raw"

files = [
    "floodevents_indofloods.csv",
    "catchment_characteristics_indofloods.csv",
    "precipitation_variables_indofloods.csv",
]

for filename in files:
    path = DATA_DIR / filename

    print("\n" + "=" * 70)
    print(f"FILE: {filename}")
    print("=" * 70)

    if not path.exists():
        print("FILE NOT FOUND:", path)
        continue

    df = pd.read_csv(path)

    print("\nShape:", df.shape)

    print("\nColumn names:")
    for column in df.columns:
        print("-", column)

    print("\nData types:")
    print(df.dtypes)

    print("\nMissing values:")
    print(df.isnull().sum())

    print("\nFirst 5 rows:")
    print(df.head().to_string())

    print("\nDuplicate rows:", df.duplicated().sum())
