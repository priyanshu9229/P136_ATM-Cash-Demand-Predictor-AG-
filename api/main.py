from fastapi import FastAPI, HTTPException
import json
import os
from datetime import datetime

# Initialize FastAPI application
app = FastAPI(
    title="P136 ATM Cash Demand Predictor API",
    version="1.0.0",
    description="Production REST API for automated ATM daily cash replenishment forecasting."
)

METADATA_PATH = os.path.join(os.path.dirname(__file__), "..", "models", "pipeline_metadata.json")
MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "models", "atm_cash_demand_pipeline.joblib")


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
    model_exists = os.path.exists(MODEL_PATH)
    metadata_exists = os.path.exists(METADATA_PATH)

    return {
        "status": "healthy" if (model_exists and metadata_exists) else "degraded",
        "model_artifact_available": model_exists,
        "metadata_available": metadata_exists,
        "timestamp": datetime.utcnow().isoformat()
    }


@app.get("/metadata", tags=["Model Info"])
def get_model_metadata():
    """Retrieve production model schema, hyperparameters, and test performance metrics."""
    if not os.path.exists(METADATA_PATH):
        raise HTTPException(status_code=404, detail="Pipeline metadata file not found.")

    with open(METADATA_PATH, "r", encoding="utf-8") as f:
        metadata = json.load(f)

    return metadata
