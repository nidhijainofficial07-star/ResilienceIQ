
from pathlib import Path
import pandas as pd

DATA_DIR = Path(__file__).resolve().parent.parent / "data" / "raw"

events = pd.read_csv(DATA_DIR / "floodevents_indofloods.csv")
rainfall = pd.read_csv(DATA_DIR / "precipitation_variables_indofloods.csv")
catchments = pd.read_csv(DATA_DIR / "catchment_characteristics_indofloods.csv")

# Extract gauge ID from EventID.
# Example: INDOFLOODS-gauge-1010-1 -> INDOFLOODS-gauge-1010
events["GaugeID"] = events["EventID"].str.rsplit("-", n=1).str[0]

print("\n--- FLOOD TYPE DISTRIBUTION ---")
print(events["Flood Type"].value_counts(dropna=False))

print("\n--- UNIQUE GAUGE COUNTS ---")
print("Event gauges:", events["GaugeID"].nunique())
print("Catchment gauges:", catchments["GaugeID"].nunique())

print("\n--- GAUGE MATCHING ---")
matched = events["GaugeID"].isin(catchments["GaugeID"])
print("Matched event records:", matched.sum())
print("Unmatched event records:", (~matched).sum())

print("\n--- EVENT DATE RANGE ---")
events["Start Date"] = pd.to_datetime(events["Start Date"], errors="coerce")
print(events["Start Date"].min(), "to", events["Start Date"].max())

print("\n--- MERGE CHECK ---")
merged = events.merge(rainfall, on="EventID", how="inner")
merged = merged.merge(catchments, on="GaugeID", how="left")

print("Merged dataset shape:", merged.shape)
print("Missing catchment matches:", merged["Drainage Area"].isna().sum())
print("Missing target labels:", merged["Flood Type"].isna().sum())
