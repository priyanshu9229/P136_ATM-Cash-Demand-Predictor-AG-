import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime, date
from typing import Optional

from api.database import Base


class ATM(Base):
    """ATM master entity representing individual physical terminal configurations."""
    __tablename__ = "atms"

    atm_id: Mapped[str] = mapped_column(sa.String(10), primary_key=True)
    location_type: Mapped[str] = mapped_column(sa.String(20), nullable=False)
    max_capacity_inr: Mapped[float] = mapped_column(sa.Float, nullable=False)
    status: Mapped[str] = mapped_column(sa.String(15), nullable=False, default="Active")
    created_at: Mapped[datetime] = mapped_column(sa.DateTime, default=datetime.utcnow)


class DailyCashDemand(Base):
    """Historical daily cash demand and dispensing observations per ATM terminal."""
    __tablename__ = "daily_cash_demand"

    record_id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    atm_id: Mapped[str] = mapped_column(sa.String(10), sa.ForeignKey("atms.atm_id"), nullable=False)
    date: Mapped[date] = mapped_column(sa.Date, nullable=False, index=True)
    withdrawal_amount: Mapped[float] = mapped_column(sa.Float, nullable=False)
    dispensed_inr: Mapped[Optional[float]] = mapped_column(sa.Float, nullable=True)
    refill_inr: Mapped[Optional[float]] = mapped_column(sa.Float, nullable=True)
    is_weekend: Mapped[int] = mapped_column(sa.Integer, default=0)
    is_holiday: Mapped[int] = mapped_column(sa.Integer, default=0)


class ForecastRecord(Base):
    """Audit log of ML model predictions, cassette recommendations, and post-day actuals."""
    __tablename__ = "forecast_records"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    request_timestamp: Mapped[datetime] = mapped_column(sa.DateTime, default=datetime.utcnow, index=True)
    forecast_date: Mapped[date] = mapped_column(sa.Date, index=True, nullable=False)
    predicted_demand_inr: Mapped[float] = mapped_column(sa.Float, nullable=False)
    predicted_demand_lakhs: Mapped[float] = mapped_column(sa.Float, nullable=False)
    recommended_cassettes: Mapped[int] = mapped_column(sa.Integer, nullable=False)
    cassette_capacity_inr: Mapped[float] = mapped_column(sa.Float, default=1250000.0)
    actual_demand_inr: Mapped[Optional[float]] = mapped_column(sa.Float, nullable=True)
    error_inr: Mapped[Optional[float]] = mapped_column(sa.Float, nullable=True)
    model_version: Mapped[str] = mapped_column(sa.String(20), default="1.0.0")
    input_features_json: Mapped[str] = mapped_column(sa.Text, nullable=False)


class User(Base):
    """User account entity for role-based access control (RBAC)."""
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(sa.String(50), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(sa.String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(sa.String(100), nullable=False)
    role: Mapped[str] = mapped_column(sa.String(30), nullable=False, default="treasury_officer")
    is_active: Mapped[int] = mapped_column(sa.Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(sa.DateTime, default=datetime.utcnow)
