from fastapi import FastAPI, HTTPException, Depends, Query, status
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from sqlalchemy.orm import Session
from sqlalchemy import text
import joblib
import pandas as pd
import math
import json
import os
from datetime import datetime, date
from typing import List

from api.schemas import (
    CashDemandPredictionRequest,
    CashDemandPredictionResponse,
    ForecastHistoryItem,
    ReconciliationRequest,
    ReconciliationResponse,
    HealthResponse,
    ServiceInfoResponse,
    LoginRequest,
    TokenResponse,
    UserInfoResponse
)
from api.database import engine, Base, get_db
from api.models import ForecastRecord, User
from api.auth import (
    seed_demo_users,
    verify_password,
    create_access_token,
    get_current_user,
    require_role
)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "models", "atm_cash_demand_pipeline.joblib")
METADATA_PATH = os.path.join(os.path.dirname(__file__), "..", "models", "pipeline_metadata.json")

# Operational constant: 1 standard ATM cassette holds ₹12.50 Lakhs (established in Stage 7.1)
CASSETTE_CAPACITY_INR = 1250000.0

REQUIRED_FEATURES = [
    "day", "month",
    "lag_1", "lag_2", "lag_3", "lag_7", "lag_14",
    "rolling_mean_7", "rolling_std_7", "rolling_mean_14", "rolling_cv_7",
    "day_of_week", "is_weekend", "is_month_start", "is_month_end", "is_salary_day"
]


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load model once into application memory on startup, initialize database tables, and clean up on shutdown."""
    if os.path.exists(MODEL_PATH):
        app.state.model = joblib.load(MODEL_PATH)
    else:
        app.state.model = None

    # Ensure database schema is initialized and demo accounts are seeded
    Base.metadata.create_all(bind=engine)
    with Session(bind=engine) as session:
        seed_demo_users(session)

    yield
    app.state.model = None


# Initialize FastAPI application
app = FastAPI(
    title="P136 ATM Cash Demand Predictor API",
    version="1.0.0",
    description="Production REST API for automated ATM daily cash replenishment forecasting with relational persistence.",
    lifespan=lifespan
)

# Enable CORS for frontend dashboard communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", response_model=ServiceInfoResponse, tags=["General"])
def read_root():
    """Root endpoint providing service identification and status."""
    return {
        "service": "P136 ATM Cash Demand Predictor API",
        "version": "1.0.0",
        "status": "online",
        "documentation": "/docs",
        "timestamp": datetime.utcnow().isoformat()
    }


@app.post("/auth/login", response_model=TokenResponse, tags=["Authentication"])
def login(credentials: LoginRequest, db: Session = Depends(get_db)):
    """
    Authenticate user credentials and issue a signed JSON Web Token (JWT).
    Enforces password verification against stored PBKDF2 hash.
    """
    user = db.query(User).filter(User.username == credentials.username).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is deactivated."
        )

    # Issue JWT token encoding user identity and role claim
    access_token = create_access_token({
        "sub": user.username,
        "role": user.role,
        "full_name": user.full_name
    })

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserInfoResponse(
            username=user.username,
            full_name=user.full_name,
            role=user.role
        )
    )


@app.get("/auth/me", response_model=UserInfoResponse, tags=["Authentication"])
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """Retrieve profile and assigned operational role for the currently authenticated user."""
    return UserInfoResponse(
        username=current_user.username,
        full_name=current_user.full_name,
        role=current_user.role
    )


@app.get("/health", response_model=HealthResponse, tags=["Monitoring"])
def health_check(db: Session = Depends(get_db)):
    """Health check endpoint for container orchestrators and monitoring probes."""
    model_loaded = hasattr(app.state, "model") and app.state.model is not None
    model_file_exists = os.path.exists(MODEL_PATH)
    metadata_exists = os.path.exists(METADATA_PATH)

    try:
        db.execute(text("SELECT 1"))
        db_connected = True
    except Exception:
        db_connected = False

    return {
        "status": "healthy" if (model_loaded and metadata_exists and db_connected) else "degraded",
        "model_loaded": model_loaded,
        "model_file_exists": model_file_exists,
        "metadata_available": metadata_exists,
        "database_connected": db_connected,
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


@app.post("/predict", response_model=CashDemandPredictionResponse, tags=["Forecasting"])
def predict_cash_demand(
    request: CashDemandPredictionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["treasury_officer", "admin"]))
):
    """
    Generate daily ATM cash demand forecast, cassette replenishment recommendations,
    and persist the prediction into the relational audit database.
    """
    # 1. Verify model readiness
    if not hasattr(app.state, "model") or app.state.model is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Forecasting model is not loaded or unavailable."
        )

    # 2. Extract validated dictionary and arrange into strictly ordered DataFrame
    payload = request.model_dump()
    try:
        input_data = {feat: [payload[feat]] for feat in REQUIRED_FEATURES}
        input_df = pd.DataFrame(input_data)

        # 3. Pipeline inference
        raw_pred = app.state.model.predict(input_df)[0]
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference computation error: {str(exc)}"
        )

    # 4. Business translations
    predicted_demand_inr = round(float(raw_pred), 2)
    predicted_demand_lakhs = round(predicted_demand_inr / 1e5, 2)
    recommended_cassettes = math.ceil(max(predicted_demand_inr, 0) / CASSETTE_CAPACITY_INR)

    # 5. Persist prediction audit log into relational database
    try:
        # Construct target forecast date (default to 2023 season if within historical bounds)
        forecast_dt = date(2023, int(payload["month"]), int(payload["day"]))
    except ValueError:
        forecast_dt = date.today()

    record = ForecastRecord(
        forecast_date=forecast_dt,
        predicted_demand_inr=predicted_demand_inr,
        predicted_demand_lakhs=predicted_demand_lakhs,
        recommended_cassettes=recommended_cassettes,
        cassette_capacity_inr=CASSETTE_CAPACITY_INR,
        model_version="1.0.0",
        input_features_json=json.dumps(payload)
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return CashDemandPredictionResponse(
        status="success",
        predicted_cash_demand_inr=predicted_demand_inr,
        predicted_cash_demand_lakhs=predicted_demand_lakhs,
        recommended_cassettes=recommended_cassettes,
        cassette_capacity_inr=CASSETTE_CAPACITY_INR,
        currency="INR",
        timestamp=datetime.utcnow().isoformat(),
        prediction_id=record.id
    )


@app.get("/history", response_model=List[ForecastHistoryItem], tags=["Audit & History"])
def get_forecast_history(
    limit: int = Query(50, ge=1, le=500, description="Maximum number of historical records to retrieve"),
    skip: int = Query(0, ge=0, description="Number of records to skip for pagination"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve historical prediction audit logs chronologically ordered (most recent first).
    Supports pagination for the React dashboard.
    """
    records = (
        db.query(ForecastRecord)
        .order_by(ForecastRecord.request_timestamp.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [
        ForecastHistoryItem(
            id=r.id,
            request_timestamp=r.request_timestamp.isoformat(),
            forecast_date=str(r.forecast_date),
            predicted_demand_inr=r.predicted_demand_inr,
            predicted_demand_lakhs=r.predicted_demand_lakhs,
            recommended_cassettes=r.recommended_cassettes,
            cassette_capacity_inr=r.cassette_capacity_inr,
            actual_demand_inr=r.actual_demand_inr,
            error_inr=r.error_inr,
            model_version=r.model_version,
            input_features_json=r.input_features_json
        )
        for r in records
    ]


@app.post("/history/{record_id}/reconcile", response_model=ReconciliationResponse, tags=["Audit & History"])
def reconcile_actual_demand(
    record_id: int,
    request: ReconciliationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["treasury_officer", "admin"]))
):
    """
    Reconcile actual end-of-day cash withdrawals against a previously recorded forecast.
    Calculates forecasting error (actual - predicted) and absolute percentage error.
    """
    record = db.query(ForecastRecord).filter(ForecastRecord.id == record_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Forecast record with ID {record_id} not found."
        )

    record.actual_demand_inr = request.actual_demand_inr
    record.error_inr = round(request.actual_demand_inr - record.predicted_demand_inr, 2)
    db.commit()
    db.refresh(record)

    ape = round(abs(record.error_inr) / record.actual_demand_inr * 100.0, 2) if record.actual_demand_inr > 0 else 0.0

    return ReconciliationResponse(
        status="reconciled",
        id=record.id,
        forecast_date=str(record.forecast_date),
        predicted_demand_inr=record.predicted_demand_inr,
        actual_demand_inr=record.actual_demand_inr,
        error_inr=record.error_inr,
        absolute_percentage_error=ape,
        message="Actual evening withdrawals successfully reconciled against model forecast."
    )
