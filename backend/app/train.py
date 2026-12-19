
from pathlib import Path
import json

import joblib
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
)
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder


# --------------------------------------------------
# 1. Paths
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data" / "raw"
MODEL_DIR = BASE_DIR / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)


# --------------------------------------------------
# 2. Load and combine datasets
# --------------------------------------------------

events = pd.read_csv(DATA_DIR / "floodevents_indofloods.csv")
rainfall = pd.read_csv(DATA_DIR / "precipitation_variables_indofloods.csv")
catchments = pd.read_csv(
    DATA_DIR / "catchment_characteristics_indofloods.csv"
)

# Extract gauge ID from EventID
events["GaugeID"] = events["EventID"].str.rsplit("-", n=1).str[0]

# Merge using actual matching identifiers
data = events.merge(rainfall, on="EventID", how="inner")
data = data.merge(catchments, on="GaugeID", how="inner")

print("Combined dataset:", data.shape)


# --------------------------------------------------
# 3. Select input features
# --------------------------------------------------

rainfall_features = [
    "T1d", "T2d", "T3d", "T4d", "T5d",
    "T6d", "T7d", "T8d", "T9d", "T10d"
]

numeric_features = [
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
]

categorical_features = [
    "KoppenGeiger Climate Type",
    "Land cover",
    "Soil type",
    "lithology type",
]

feature_columns = (
    rainfall_features + numeric_features + categorical_features
)

target_column = "Flood Type"

# Keep only selected inputs and target
data = data[feature_columns + [target_column, "GaugeID"]].copy()

# Remove rows with missing target or invalid labels
data = data.dropna(subset=[target_column])
data = data[data[target_column].isin(["Flood", "Severe Flood"])]

X = data[feature_columns]
y = data[target_column]
groups = data["GaugeID"]

print("\nTarget distribution:")
print(y.value_counts())


# --------------------------------------------------
# 4. Preprocessing
# --------------------------------------------------

numeric_pipeline = Pipeline([
    ("imputer", SimpleImputer(strategy="median"))
])

categorical_pipeline = Pipeline([
    ("imputer", SimpleImputer(strategy="most_frequent")),
    ("encoder", OneHotEncoder(handle_unknown="ignore"))
])

preprocessor = ColumnTransformer([
    ("numeric", numeric_pipeline, rainfall_features + numeric_features),
    ("categorical", categorical_pipeline, categorical_features),
])


# --------------------------------------------------
# 5. Split by gauge
# --------------------------------------------------

# Events from the same gauge must not appear in both
# training and testing sets.

splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.20,
    random_state=42
)

train_indices, test_indices = next(
    splitter.split(X, y, groups=groups)
)

X_train = X.iloc[train_indices]
X_test = X.iloc[test_indices]

y_train = y.iloc[train_indices]
y_test = y.iloc[test_indices]

print("\nTraining records:", len(X_train))
print("Testing records:", len(X_test))
print(
    "Training gauges:",
    groups.iloc[train_indices].nunique()
)
print(
    "Testing gauges:",
    groups.iloc[test_indices].nunique()
)


# --------------------------------------------------
# 6. Build and train Random Forest
# --------------------------------------------------

model = Pipeline([
    ("preprocessor", preprocessor),
    ("classifier", RandomForestClassifier(
        n_estimators=300,
        max_depth=12,
        min_samples_split=5,
        min_samples_leaf=2,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1
    ))
])

print("\nTraining model...")

model.fit(X_train, y_train)


# --------------------------------------------------
# 7. Evaluate model
# --------------------------------------------------

predictions = model.predict(X_test)

accuracy = accuracy_score(y_test, predictions)

print("\n" + "=" * 55)
print("MODEL EVALUATION")
print("=" * 55)

print(f"\nAccuracy: {accuracy:.4f}")

print("\nClassification Report:")
print(
    classification_report(
        y_test,
        predictions,
        zero_division=0
    )
)

print("\nConfusion Matrix:")
print(confusion_matrix(
    y_test,
    predictions,
    labels=["Flood", "Severe Flood"]
))


# --------------------------------------------------
# 8. Feature importance
# --------------------------------------------------

classifier = model.named_steps["classifier"]
processed_features = (
    model.named_steps["preprocessor"].get_feature_names_out()
)

importance = pd.DataFrame({
    "Feature": processed_features,
    "Importance": classifier.feature_importances_
})

importance = importance.sort_values(
    by="Importance",
    ascending=False
)

print("\nTop 15 Important Features:")
print(importance.head(15).to_string(index=False))


# --------------------------------------------------
# 9. Save trained model and metadata
# --------------------------------------------------

model_path = MODEL_DIR / "flood_model.joblib"
metadata_path = MODEL_DIR / "model_metadata.json"

joblib.dump(model, model_path)

metadata = {
    "model_name": "ResilienceIQ Flood Severity Classifier",
    "model_type": "Random Forest Classifier",
    "model_version": "1.0",
    "target": target_column,
    "classes": ["Flood", "Severe Flood"],
    "accuracy": float(accuracy),
    "training_records": int(len(X_train)),
    "testing_records": int(len(X_test)),
    "split_method": "GroupShuffleSplit by GaugeID",
    "features": feature_columns,
    "feature_importance": [
    {
        "feature": str(row["Feature"]),
        "importance": float(row["Importance"])
    }
    for _, row in importance.head(10).iterrows()
],
    "limitation": (
        "Classifies severity of documented flood events; "
        "does not predict flood occurrence or infrastructure failure."
    )
}

with open(metadata_path, "w", encoding="utf-8") as file:
    json.dump(metadata, file, indent=4)

print("\n" + "=" * 55)
print("TRAINING COMPLETE")
print("=" * 55)
print("Saved model:", model_path)
print("Saved metadata:", metadata_path)
