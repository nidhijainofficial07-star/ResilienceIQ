
from pathlib import Path
from typing import Any

import joblib
import json
import pandas as pd

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from sqlalchemy.orm import Session
from fastapi import Depends

from .database import get_db, init_db
from .models import Outage
from .schemas import OutageCreate, OutageResponse

from .graph_engine import analyze_cascade
from .schemas import CascadeRequest
# --------------------------------------------------
# Load trained model
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "models" / "flood_model.joblib"
METADATA_PATH = BASE_DIR / "models" / "model_metadata.json"

if not MODEL_PATH.exists():
    raise FileNotFoundError("Trained flood model not found. Run app/train.py first.")

model = joblib.load(MODEL_PATH)

with open(METADATA_PATH, "r", encoding="utf-8") as file:
    metadata = json.load(file)


# --------------------------------------------------
# FastAPI application
# --------------------------------------------------

app = FastAPI(
    title="ResilienceIQ API",
    description="Flood severity classification and infrastructure risk analysis API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Development only
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database tables
init_db()

# --------------------------------------------------
# Request schema
# --------------------------------------------------

class PredictionRequest(BaseModel):
    features: dict[str, Any]


# --------------------------------------------------
# Health endpoint
# --------------------------------------------------

@app.get("/api/health")
def health_check():
    return {
        "status": "running",
        "project": "ResilienceIQ",
        "model_loaded": True,
        "model_name": metadata["model_name"],
        "model_version": metadata["model_version"]
    }


# --------------------------------------------------
# Model information endpoint
# --------------------------------------------------

@app.get("/api/model-info")
def model_info():
    return metadata


# --------------------------------------------------
# Flood severity prediction
# --------------------------------------------------

@app.post("/api/predict")
def predict_flood(request: PredictionRequest):

    required_features = metadata["features"]

    missing_features = [
        feature for feature in required_features
        if feature not in request.features
    ]

    if missing_features:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "Some required input features are missing.",
                "missing_features": missing_features
            }
        )

    try:
        input_data = pd.DataFrame(
            [{feature: request.features[feature]
              for feature in required_features}],
            columns=required_features
        )

        prediction = model.predict(input_data)[0]
        probabilities = model.predict_proba(input_data)[0]

        probability_map = {
            str(label): round(float(probability), 4)
            for label, probability in zip(
                model.classes_,
                probabilities
            )
        }

        confidence = probability_map[str(prediction)]

        return {
            "project": "ResilienceIQ",
            "prediction": str(prediction),
            "confidence": confidence,
            "class_probabilities": probability_map,
            "model_version": metadata["model_version"],
            "prediction_type": "Flood event severity classification",
            "illustrative": False,
            "limitations": (
                "Classifies documented flood-event severity. "
                "Does not predict flood occurrence or actual "
                "infrastructure failure."
            )
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )

@app.get("/api/predict/sample")
def predict_sample():

    events_path = BASE_DIR / "data" / "raw" / "floodevents_indofloods.csv"
    rainfall_path = BASE_DIR / "data" / "raw" / "precipitation_variables_indofloods.csv"
    catchments_path = BASE_DIR / "data" / "raw" / "catchment_characteristics_indofloods.csv"

    events = pd.read_csv(events_path)
    rainfall = pd.read_csv(rainfall_path)
    catchments = pd.read_csv(catchments_path)

    events["GaugeID"] = events["EventID"].str.rsplit("-", n=1).str[0]

    data = events.merge(rainfall, on="EventID", how="inner")
    data = data.merge(catchments, on="GaugeID", how="inner")

    row = data.iloc[0]
    features = metadata["features"]

    input_data = pd.DataFrame([
        {feature: row[feature] for feature in features}
    ])

    prediction = model.predict(input_data)[0]
    probabilities = model.predict_proba(input_data)[0]

    probability_map = {
        str(label): round(float(probability), 4)
        for label, probability in zip(model.classes_, probabilities)
    }

    return {
        "event_id": row["EventID"],
        "actual_class": row["Flood Type"],
        "prediction": str(prediction),
        "confidence": probability_map[str(prediction)],
        "class_probabilities": probability_map,
        "model_version": metadata["model_version"],
        "prediction_type": "Historical flood event severity classification",
"illustrative": False,
"feature_importance": metadata.get("feature_importance", []),
    }



# --------------------------------------------------
# Outage Management APIs
# --------------------------------------------------

# Register a new outage
@app.post(
    "/api/outages",
    response_model=OutageResponse,
    status_code=201
)
def register_outage(
    outage_data: OutageCreate,
    db: Session = Depends(get_db)
):
    new_outage = Outage(
        node_id=outage_data.node_id,
        node_name=outage_data.node_name,
        service=outage_data.service,
        reason=outage_data.reason,
        severity=outage_data.severity,
        description=outage_data.description,
        status="Active"
    )

    db.add(new_outage)
    db.commit()
    db.refresh(new_outage)

    return new_outage


# Retrieve all outages
@app.get(
    "/api/outages",
    response_model=list[OutageResponse]
)
def get_outages(db: Session = Depends(get_db)):
    return (
        db.query(Outage)
        .order_by(Outage.registered_at.desc())
        .all()
    )


# Retrieve active outages
@app.get(
    "/api/outages/active",
    response_model=list[OutageResponse]
)
def get_active_outages(db: Session = Depends(get_db)):
    return (
        db.query(Outage)
        .filter(Outage.status == "Active")
        .order_by(Outage.registered_at.desc())
        .all()
    )


# Resolve an outage
@app.patch(
    "/api/outages/{outage_id}/resolve",
    response_model=OutageResponse
)
def resolve_outage(
    outage_id: int,
    db: Session = Depends(get_db)
):
    outage = db.query(Outage).filter(
        Outage.id == outage_id
    ).first()

    if outage is None:
        raise HTTPException(
            status_code=404,
            detail="Outage not found"
        )

    outage.status = "Resolved"

    db.commit()
    db.refresh(outage)

    return outage

@app.post("/api/simulate-cascade")
def simulate_cascade(request: CascadeRequest):

    try:
        result = analyze_cascade(request.start_node_id)

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error)
        )

@app.get("/api/outages/{outage_id}/impact")
def get_outage_impact(
    outage_id: int,
    db: Session = Depends(get_db)
):

    # Find the outage in the database
    outage = db.query(Outage).filter(
        Outage.id == outage_id
    ).first()

    # Check whether the outage exists
    if outage is None:
        raise HTTPException(
            status_code=404,
            detail="Outage not found"
        )

    # Analyze the infrastructure dependency graph
    try:
        cascade_result = analyze_cascade(outage.node_id)

    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="The outage references an unknown infrastructure node."
        )

    return {
        "outage_id": outage.id,
        "node_id": outage.node_id,
        "node_name": outage.node_name,
        "service": outage.service,
        "severity": outage.severity,
        "status": outage.status,
        "cascade_analysis": cascade_result
    }