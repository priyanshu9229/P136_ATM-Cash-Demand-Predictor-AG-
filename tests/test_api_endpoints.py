from fastapi.testclient import TestClient
from api.main import app

client = TestClient(app)

SAMPLE_VALID_PAYLOAD = {
    "day": 9,
    "month": 6,
    "day_of_week": 4,
    "is_weekend": 0,
    "is_month_start": 0,
    "is_month_end": 0,
    "is_salary_day": 0,
    "lag_1": 14777150.0,
    "lag_2": 14521200.0,
    "lag_3": 14371900.0,
    "lag_7": 20192000.0,
    "lag_14": 16384100.0,
    "rolling_mean_7": 16338964.28,
    "rolling_std_7": 2401648.58,
    "rolling_mean_14": 15910792.86,
    "rolling_cv_7": 0.147
}


def test_root_endpoint():
    """Verify that root endpoint returns service identification and 200 OK."""
    with TestClient(app) as client:
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert data["service"] == "P136 ATM Cash Demand Predictor API"
        assert data["status"] == "online"
        assert "documentation" in data


def test_health_endpoint():
    """Verify health check returns 200 OK and healthy status."""
    with TestClient(app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["model_loaded"] is True
        assert data["metadata_available"] is True


def test_metadata_endpoint():
    """Verify model metadata endpoint returns correct feature schema."""
    with TestClient(app) as client:
        response = client.get("/metadata")
        assert response.status_code == 200
        data = response.json()
        assert data["feature_count"] == 16
        assert "lag_1" in data["all_feature_order"]
        assert "test_performance" in data


def test_predict_endpoint_valid_payload():
    """Verify that POST /predict returns valid cash demand forecast and cassette count."""
    with TestClient(app) as client:
        response = client.post("/predict", json=SAMPLE_VALID_PAYLOAD)
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "success"
        assert data["predicted_cash_demand_inr"] > 10000000.0
        assert data["predicted_cash_demand_lakhs"] > 100.0
        assert data["recommended_cassettes"] >= 8
        assert data["currency"] == "INR"


def test_predict_endpoint_missing_feature():
    """Verify that POST /predict returns 422 Unprocessable Entity when required fields are missing."""
    incomplete_payload = SAMPLE_VALID_PAYLOAD.copy()
    del incomplete_payload["lag_7"]
    del incomplete_payload["is_salary_day"]

    with TestClient(app) as client:
        response = client.post("/predict", json=incomplete_payload)
        assert response.status_code == 422
        data = response.json()
        assert "detail" in data
        missing_fields = [err["loc"][-1] for err in data["detail"]]
        assert "lag_7" in missing_fields
        assert "is_salary_day" in missing_fields


def test_predict_endpoint_out_of_bounds_validation():
    """Verify that Pydantic rejects out-of-range inputs (e.g. month=15, day=35, negative lag)."""
    invalid_payload = SAMPLE_VALID_PAYLOAD.copy()
    invalid_payload["month"] = 15  # Out of range (1-12)
    invalid_payload["day"] = 35    # Out of range (1-31)
    invalid_payload["lag_1"] = -500.0  # Cannot have negative cash demand

    with TestClient(app) as client:
        response = client.post("/predict", json=invalid_payload)
        assert response.status_code == 422
        data = response.json()
        err_fields = [err["loc"][-1] for err in data["detail"]]
        assert "month" in err_fields
        assert "day" in err_fields
        assert "lag_1" in err_fields
