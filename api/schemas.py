from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional


class CashDemandPredictionRequest(BaseModel):
    """
    Pydantic schema validating input features for daily ATM cash demand forecasting.
    Includes type enforcement, range validation, and Swagger UI examples.
    """
    day: int = Field(..., ge=1, le=31, description="Day of the month (1-31)", examples=[9])
    month: int = Field(..., ge=1, le=12, description="Month of the year (1-12)", examples=[6])
    day_of_week: int = Field(..., ge=0, le=6, description="Day of week (0=Monday, 6=Sunday)", examples=[4])
    is_weekend: int = Field(..., ge=0, le=1, description="Weekend flag (1 if Saturday or Sunday, else 0)", examples=[0])
    is_month_start: int = Field(..., ge=0, le=1, description="Month-start flag (1 if day <= 5, else 0)", examples=[0])
    is_month_end: int = Field(..., ge=0, le=1, description="Month-end flag (1 if day >= 28, else 0)", examples=[0])
    is_salary_day: int = Field(..., ge=0, le=1, description="Corporate/Government salary day flag (0 or 1)", examples=[0])

    lag_1: float = Field(..., ge=0.0, description="Yesterday's total cash demand in INR", examples=[14777150.0])
    lag_2: float = Field(..., ge=0.0, description="Cash demand 2 days ago in INR", examples=[14521200.0])
    lag_3: float = Field(..., ge=0.0, description="Cash demand 3 days ago in INR", examples=[14371900.0])
    lag_7: float = Field(..., ge=0.0, description="Same day last week cash demand in INR", examples=[20192000.0])
    lag_14: float = Field(..., ge=0.0, description="Same day 2 weeks ago cash demand in INR", examples=[16384100.0])

    rolling_mean_7: float = Field(..., ge=0.0, description="7-day shifted rolling mean cash demand", examples=[16338964.28])
    rolling_std_7: float = Field(..., ge=0.0, description="7-day shifted rolling standard deviation", examples=[2401648.58])
    rolling_mean_14: float = Field(..., ge=0.0, description="14-day shifted rolling mean cash demand", examples=[15910792.86])
    rolling_cv_7: float = Field(..., ge=0.0, description="7-day coefficient of variation (rolling_std / rolling_mean)", examples=[0.147])


class CashDemandPredictionResponse(BaseModel):
    """
    Pydantic schema defining the structured response for cash demand forecasts.
    """
    status: str = Field("success", description="Prediction status code")
    predicted_cash_demand_inr: float = Field(..., description="Forecasted daily network cash demand in INR")
    predicted_cash_demand_lakhs: float = Field(..., description="Forecasted cash demand expressed in Lakhs (₹)")
    recommended_cassettes: int = Field(..., description="Recommended standard 12.5L physical cash cassettes to load")
    cassette_capacity_inr: float = Field(1250000.0, description="Capacity per physical ATM cassette (₹12,50,000)")
    currency: str = Field("INR", description="Currency standard")
    timestamp: str = Field(..., description="ISO 8601 prediction timestamp")
    prediction_id: Optional[int] = Field(None, description="Audit record primary key in database")


class ForecastHistoryItem(BaseModel):
    """
    Pydantic schema representing a stored historical prediction audit record.
    """
    id: int
    request_timestamp: str
    forecast_date: str
    predicted_demand_inr: float
    predicted_demand_lakhs: float
    recommended_cassettes: int
    cassette_capacity_inr: float
    actual_demand_inr: Optional[float] = None
    error_inr: Optional[float] = None
    model_version: str
    input_features_json: str


class ReconciliationRequest(BaseModel):
    """
    Pydantic schema for reconciling actual end-of-day withdrawals against model predictions.
    """
    actual_demand_inr: float = Field(..., ge=0.0, description="Actual end-of-day network cash withdrawn in INR", examples=[15714000.0])


class ReconciliationResponse(BaseModel):
    """
    Pydantic schema returning reconciled drift metrics and residual analysis.
    """
    status: str
    id: int
    forecast_date: str
    predicted_demand_inr: float
    actual_demand_inr: float
    error_inr: float
    absolute_percentage_error: float
    message: str


class HealthResponse(BaseModel):
    """
    Pydantic schema for service health status probing.
    """
    status: str
    model_loaded: bool
    model_file_exists: bool
    metadata_available: bool
    database_connected: bool
    timestamp: str


class ServiceInfoResponse(BaseModel):
    """
    Pydantic schema for root API identification.
    """
    service: str
    version: str
    status: str
    documentation: str
    timestamp: str


class LoginRequest(BaseModel):
    """
    Pydantic schema validating user authentication credentials.
    """
    username: str = Field(..., description="User account username", examples=["treasury"])
    password: str = Field(..., description="User account password", examples=["Treasury@123"])


class UserInfoResponse(BaseModel):
    """
    Pydantic schema returning authenticated user identity and role.
    """
    username: str
    full_name: str
    role: str


class TokenResponse(BaseModel):
    """
    Pydantic schema returning signed JWT access token and session metadata.
    """
    access_token: str
    token_type: str = "bearer"
    user: UserInfoResponse
