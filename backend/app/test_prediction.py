
from pathlib import Path
import json
import urllib.request
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data" / "raw"

# Load datasets
events = pd.read_csv(DATA_DIR / "floodevents_indofloods.csv")
rainfall = pd.read_csv(DATA_DIR / "precipitation_variables_indofloods.csv")
catchments = pd.read_csv(
    DATA_DIR / "catchment_characteristics_indofloods.csv"
)

# Join datasets using verified identifiers
events["GaugeID"] = events["EventID"].str.rsplit("-", n=1).str[0]

data = events.merge(rainfall, on="EventID")
data = data.merge(catchments, on="GaugeID")

# Use the same features as the trained model
features = [
    "T1d", "T2d", "T3d", "T4d", "T5d",
    "T6d", "T7d", "T8d", "T9d", "T10d",
    "Drainage Area",
    "Catchment Relief",
    "Catchment Length",
    "Sinuosity Index",
    "Form Factor",
    "Drainage Density",
    "Annual Mean Temperature",
    "Annual Precipitation",
    "Precipitation Seasonality",
    "Road Density",
    "Urban percentage",
    "Population Density",
    "KoppenGeiger Climate Type",
    "Land cover",
    "Soil type",
    "lithology type",
]

# Select one real documented event
row = data.iloc[0]

payload = {
    "features": {
        feature: (
            None if pd.isna(row[feature])
            else row[feature].item()
            if hasattr(row[feature], "item")
            else row[feature]
        )
        for feature in features
    }
}

request = urllib.request.Request(
    "http://127.0.0.1:8000/api/predict",
    data=json.dumps(payload).encode("utf-8"),
    headers={"Content-Type": "application/json"},
    method="POST",
)

print("Sending real dataset record to ResilienceIQ API...")
print("Event ID:", row["EventID"])
print("Actual recorded class:", row["Flood Type"])

try:
    with urllib.request.urlopen(request) as response:
        result = json.loads(response.read().decode("utf-8"))

    print("\nAPI RESPONSE:")
    print(json.dumps(result, indent=4))

except Exception as error:
    print("\nAPI test failed:", error)
