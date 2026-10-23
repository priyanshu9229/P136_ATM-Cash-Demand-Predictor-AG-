from fastapi import FastAPI, HTTPException, status
from contextlib import asynccontextmanager
import joblib
import pandas as pd
import math
import json
import os
from datetime import datetime

MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "models", "atm_cash_demand_pipeline.joblib")
METADATA_PATH = os.path.join(os.path.dirname(__file__), "..", "models", "pipeline_metadata.json")

# Operational constant: 1 ATM cassette holds ₹12.50 Lakhs (established in Stage 7.1)
CASSETTE_CAPACITY_INR = 1250000.0

REQUIRED_FEATURES = [
    "day", "month",
    "lag_1", "lag_2", "lag_3", "lag_7", "lag_14",
    "rolling_mean_7", "rolling_std_7", "rolling_mean_14", "rolling_cv_7",
    "day_of_week", "is_weekend", "is_month_start", "is_month_end", "is_salary_day"
]


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load model once into application memory on startup and clean up on shutdown."""
    if os.path.exists(MODEL_PATH):
        app.state.model = joblib.load(MODEL_PATH)
    else:
        app.state.model = None
    yield
    app.state.model = None


# Initialize FastAPI application
app = FastAPI(
    title="P136 ATM Cash Demand Predictor API",
    version="1.0.0",
    description="Production REST API for automated ATM daily cash replenishment forecasting.",
    lifespan=lifespan
)


@app.get("/", tags=["General"])
def read_root():
    """Root endpoint providing service identification and status."""
    return {
        "service": "P136 ATM Cash Demand Predictor API",
        "version": "1.0.0",
        "status": "online",
        "documentation": "/docs",
        "timestamp": datetime.utcnow().isoformat()
    }


@app.get("/health", tags=["Monitoring"])
def health_check():
    """Health check endpoint for container orchestrators and monitoring probes."""
    model_loaded = hasattr(app.state, "model") and app.state.model is not None
    model_file_exists = os.path.exists(MODEL_PATH)
    metadata_exists = os.path.exists(METADATA_PATH)

    return {
        "status": "healthy" if (model_loaded and metadata_exists) else "degraded",
        "model_loaded": model_loaded,
        "model_file_exists": model_file_exists,
        "metadata_available": metadata_exists,
        "timestamp": datetime.utcnow().isoformat()
    }


@app.get("/metadata", tags=["Model Info"])
def get_model_metadata():
    """Retrieve production model schema, hyperparameters, and test performance metrics."""
    if not os.path.exists(METADATA_PATH):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pipeline metadata file not found.")

    with open(METADATA_PATH, "r", encoding="utf-8") as f:
        metadata = json.load(f)

    return metadata


@app.post("/predict", tags=["Forecasting"])
def predict_cash_demand(payload: dict):
    """
    Generate daily ATM cash demand forecast and cassette replenishment recommendations.
    Accepts raw feature dictionary, validates required features, and applies pipeline inference.
    """
    # 1. Verify model readiness
    if not hasattr(app.state, "model") or app.state.model is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Forecasting model is not loaded or unavailable."
        )

    # 2. Validate presence of all 16 required features
    missing_features = [f for f in REQUIRED_FEATURES if f not in payload]
    if missing_features:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "error": "Missing required input features",
                "missing_features": missing_features,
                "expected_features": REQUIRED_FEATURES
            }
        )

    # 3. Construct input DataFrame with strictly ordered features
    try:
        input_data = {feat: [payload[feat]] for feat in REQUIRED_FEATURES}
        input_df = pd.DataFrame(input_data)
        
        # 4. Pipeline inference
        raw_pred = app.state.model.predict(input_df)[0]
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Inference error processing input features: {str(exc)}"
        )

    # 5. Business translation
    predicted_demand_inr = round(float(raw_pred), 2)
    predicted_demand_lakhs = round(predicted_demand_inr / 1e5, 2)
    recommended_cassettes = math.ceil(max(predicted_demand_inr, 0) / CASSETTE_CAPACITY_INR)

    return {
        "status": "success",
        "predicted_cash_demand_inr": predicted_demand_inr,
        "predicted_cash_demand_lakhs": predicted_demand_lakhs,
        "recommended_cassettes": recommended_cassettes,
        "cassette_capacity_inr": CASSETTE_CAPACITY_INR,
        "currency": "INR",
        "timestamp": datetime.utcnow().isoformat()
    }
