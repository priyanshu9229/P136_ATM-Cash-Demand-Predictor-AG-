import time
import json
import joblib
import pandas as pd
from fastapi.testclient import TestClient
from api.main import app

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


def get_auth_headers(client: TestClient, username: str = "treasury", password: str = "Treasury@123") -> dict:
    """Helper to authenticate against POST /auth/login and retrieve Bearer authorization headers."""
    res = client.post("/auth/login", json={"username": username, "password": password})
    assert res.status_code == 200, f"Login failed: {res.text}"
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


# ============================================================================
# Sub-stage 9.4.1: Endpoint Verification & Latency Benchmarking
# ============================================================================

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
    """Verify health check returns 200 OK, healthy status, and database connection."""
    with TestClient(app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["model_loaded"] is True
        assert data["metadata_available"] is True
        assert data["database_connected"] is True


def test_metadata_endpoint():
    """Verify model metadata endpoint returns correct feature schema."""
    with TestClient(app) as client:
        response = client.get("/metadata")
        assert response.status_code == 200
        data = response.json()
        assert data["feature_count"] == 16
        assert "lag_1" in data["all_feature_order"]
        assert "test_performance" in data


def test_openapi_and_docs_endpoints():
    """Verify Swagger UI and OpenAPI documentation endpoints return 200 OK."""
    with TestClient(app) as client:
        docs_res = client.get("/docs")
        assert docs_res.status_code == 200

        openapi_res = client.get("/openapi.json")
        assert openapi_res.status_code == 200
        data = openapi_res.json()
        assert "CashDemandPredictionRequest" in data["components"]["schemas"]
        assert "CashDemandPredictionResponse" in data["components"]["schemas"]


def test_prediction_latency_benchmark():
    """Verify that prediction endpoint latency is well within production SLA (< 50ms)."""
    with TestClient(app) as client:
        headers = get_auth_headers(client)
        # Warmup call
        client.post("/predict", json=SAMPLE_VALID_PAYLOAD, headers=headers)

        start_time = time.perf_counter()
        response = client.post("/predict", json=SAMPLE_VALID_PAYLOAD, headers=headers)
        latency_ms = (time.perf_counter() - start_time) * 1000

        assert response.status_code == 200
        assert latency_ms < 50.0, f"Latency {latency_ms:.2f}ms exceeded 50ms SLA"


# ============================================================================
# Sub-stage 9.4.2: Invalid Inputs & Error Handling Verification
# ============================================================================

def test_predict_endpoint_missing_feature():
    """Verify that POST /predict returns 422 Unprocessable Entity when required fields are missing."""
    incomplete_payload = SAMPLE_VALID_PAYLOAD.copy()
    del incomplete_payload["lag_7"]
    del incomplete_payload["is_salary_day"]

    with TestClient(app) as client:
        headers = get_auth_headers(client)
        response = client.post("/predict", json=incomplete_payload, headers=headers)
        assert response.status_code == 422
        data = response.json()
        missing_fields = [err["loc"][-1] for err in data["detail"]]
        assert "lag_7" in missing_fields
        assert "is_salary_day" in missing_fields


def test_predict_endpoint_out_of_bounds_validation():
    """Verify that Pydantic rejects out-of-range inputs (month=15, day=35, negative lag)."""
    invalid_payload = SAMPLE_VALID_PAYLOAD.copy()
    invalid_payload["month"] = 15
    invalid_payload["day"] = 35
    invalid_payload["lag_1"] = -500.0

    with TestClient(app) as client:
        headers = get_auth_headers(client)
        response = client.post("/predict", json=invalid_payload, headers=headers)
        assert response.status_code == 422
        data = response.json()
        err_fields = [err["loc"][-1] for err in data["detail"]]
        assert "month" in err_fields
        assert "day" in err_fields
        assert "lag_1" in err_fields


def test_predict_endpoint_wrong_data_type():
    """Verify that passing invalid types (e.g., string for numerical lag) triggers 422."""
    wrong_type_payload = SAMPLE_VALID_PAYLOAD.copy()
    wrong_type_payload["lag_1"] = "invalid_string_amount"

    with TestClient(app) as client:
        headers = get_auth_headers(client)
        response = client.post("/predict", json=wrong_type_payload, headers=headers)
        assert response.status_code == 422


def test_predict_endpoint_empty_payload():
    """Verify that an empty payload {} is rejected with 422 Unprocessable Entity."""
    with TestClient(app) as client:
        headers = get_auth_headers(client)
        response = client.post("/predict", json={}, headers=headers)
        assert response.status_code == 422


def test_predict_endpoint_wrong_method():
    """Verify that sending a GET request to /predict returns 405 Method Not Allowed."""
    with TestClient(app) as client:
        response = client.get("/predict")
        assert response.status_code == 405


# ============================================================================
# Sub-stage 9.4.3: Model/API Zero-Drift Integration Verification
# ============================================================================

def test_model_api_zero_drift_integration():
    """
    End-to-end integration test:
    Verify that API predictions on 5 real holdout days match offline pipeline predictions exactly.
    """
    model = joblib.load("models/atm_cash_demand_pipeline.joblib")
    with open("models/pipeline_metadata.json", "r", encoding="utf-8") as f:
        metadata = json.load(f)

    cols = metadata["all_feature_order"]

    # Reconstruct test sample
    df = pd.read_csv("data/processed/atm_cash_demand_cleaned.csv")
    df["date"] = pd.to_datetime(df["date"])
    daily = df.groupby("date", as_index=False).agg({"withdrawal_amount": "sum"}).rename(columns={"withdrawal_amount": "cash_demand"}).sort_values("date").reset_index(drop=True)

    daily["day_of_week"] = daily["date"].dt.dayofweek
    daily["is_weekend"] = daily["day_of_week"].isin([5, 6]).astype(int)
    daily["month"] = daily["date"].dt.month
    daily["day"] = daily["date"].dt.day
    daily["is_month_start"] = (daily["day"] <= 5).astype(int)
    daily["is_month_end"] = (daily["day"] >= 28).astype(int)
    daily["is_salary_day"] = 0

    for k in [1, 2, 3, 7, 14]:
        daily[f"lag_{k}"] = daily["cash_demand"].shift(k)

    daily["rolling_mean_7"] = daily["cash_demand"].shift(1).rolling(7).mean()
    daily["rolling_std_7"] = daily["cash_demand"].shift(1).rolling(7).std()
    daily["rolling_mean_14"] = daily["cash_demand"].shift(1).rolling(14).mean()
    daily["rolling_cv_7"] = daily["rolling_std_7"] / daily["rolling_mean_7"]

    features_df = daily.dropna().reset_index(drop=True)
    test_rows = features_df.loc[features_df["date"] >= "2023-06-09"].head(5)

    with TestClient(app) as client:
        headers = get_auth_headers(client)
        for _, row in test_rows.iterrows():
            payload = {
                k: float(row[k]) if k in ["lag_1", "lag_2", "lag_3", "lag_7", "lag_14", "rolling_mean_7", "rolling_std_7", "rolling_mean_14", "rolling_cv_7"]
                else int(row[k]) for k in cols
            }
            res = client.post("/predict", json=payload, headers=headers)
            assert res.status_code == 200
            api_pred = res.json()["predicted_cash_demand_inr"]

            # Offline pipeline prediction
            input_df = pd.DataFrame([row[cols]])
            offline_pred = round(float(model.predict(input_df)[0]), 2)

            assert api_pred == offline_pred, f"Drift detected: API {api_pred} != Offline {offline_pred}"


# ============================================================================
# Stage 10.4: Database Integration & Persistence Verification
# ============================================================================

def test_prediction_database_persistence_and_history():
    """Verify that predictions are automatically persisted and queryable via GET /history."""
    with TestClient(app) as client:
        headers = get_auth_headers(client)
        # Make a forecast request
        pred_res = client.post("/predict", json=SAMPLE_VALID_PAYLOAD, headers=headers)
        assert pred_res.status_code == 200
        pred_data = pred_res.json()
        assert "prediction_id" in pred_data
        assert pred_data["prediction_id"] is not None
        saved_id = pred_data["prediction_id"]

        # Retrieve history
        hist_res = client.get("/history?limit=10", headers=headers)
        assert hist_res.status_code == 200
        history_list = hist_res.json()
        assert len(history_list) >= 1

        # Locate saved record
        matched = [r for r in history_list if r["id"] == saved_id]
        assert len(matched) == 1
        record = matched[0]
        assert record["predicted_demand_inr"] == pred_data["predicted_cash_demand_inr"]
        assert record["recommended_cassettes"] == pred_data["recommended_cassettes"]


def test_forecast_history_reconciliation_workflow():
    """Verify end-to-end reconciliation: update actuals, compute residuals, and handle 404."""
    with TestClient(app) as client:
        headers = get_auth_headers(client)
        # 1. Create a prediction record
        pred_res = client.post("/predict", json=SAMPLE_VALID_PAYLOAD, headers=headers)
        assert pred_res.status_code == 200
        rec_id = pred_res.json()["prediction_id"]

        # 2. Reconcile with actual evening withdrawals
        actual_amount = 16000000.0
        reconcile_res = client.post(
            f"/history/{rec_id}/reconcile",
            json={"actual_demand_inr": actual_amount},
            headers=headers
        )
        assert reconcile_res.status_code == 200
        recon_data = reconcile_res.json()
        assert recon_data["status"] == "reconciled"
        assert recon_data["actual_demand_inr"] == actual_amount
        expected_error = round(actual_amount - pred_res.json()["predicted_cash_demand_inr"], 2)
        assert recon_data["error_inr"] == expected_error
        assert recon_data["absolute_percentage_error"] > 0

        # 3. Test 404 for non-existent record
        bad_res = client.post(
            "/history/999999/reconcile",
            json={"actual_demand_inr": actual_amount},
            headers=headers
        )
        assert bad_res.status_code == 404


def test_cors_preflight_and_headers():
    """Verify CORS preflight OPTIONS and response headers allow React frontend requests."""
    with TestClient(app) as client:
        # Test OPTIONS preflight request from React dev server
        response = client.options(
            "/predict",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type"
            }
        )
        assert response.status_code == 200
        assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"
        assert response.headers.get("access-control-allow-credentials") == "true"
        assert "POST" in response.headers.get("access-control-allow-methods", "")


# ============================================================================
# Phase 12 -- Stage 12.1: Authentication & User Model Verification
# ============================================================================

def test_password_hashing_and_verification():
    """Verify cryptographic password hashing (PBKDF2-HMAC-SHA256) and constant-time verification."""
    from api.auth import hash_password, verify_password

    raw_password = "SecureBankPassword2026!"
    hashed = hash_password(raw_password)

    assert hashed != raw_password
    assert hashed.startswith("pbkdf2_sha256:100000:")
    assert verify_password(raw_password, hashed) is True
    assert verify_password("WrongPassword123", hashed) is False
    assert verify_password("", hashed) is False


def test_demo_users_seeded_in_database():
    """Verify that startup lifespan seeds demo users with correct roles and hashed credentials."""
    from api.database import SessionLocal
    from api.models import User
    from api.auth import verify_password

    with TestClient(app):
        # Trigger startup lifespan
        pass

    with SessionLocal() as db:
        users = db.query(User).all()
        assert len(users) >= 3

        user_dict = {u.username: u for u in users}
        assert "treasury" in user_dict
        assert "auditor" in user_dict
        assert "admin" in user_dict

        # Verify role assignment
        assert user_dict["treasury"].role == "treasury_officer"
        assert user_dict["auditor"].role == "auditor"
        assert user_dict["admin"].role == "admin"

        # Verify password verification
        assert verify_password("Treasury@123", user_dict["treasury"].hashed_password) is True
        assert verify_password("Auditor@123", user_dict["auditor"].hashed_password) is True
        assert verify_password("Admin@123", user_dict["admin"].hashed_password) is True


# ============================================================================
# Phase 12 -- Stage 12.2: JWT Generation & Login Endpoint Verification
# ============================================================================

def test_login_successful_and_jwt_claims():
    """Verify that POST /auth/login returns a valid JWT with user identity and role claims."""
    from api.auth import decode_access_token

    with TestClient(app) as client:
        # Authenticate as Treasury Officer
        response = client.post(
            "/auth/login",
            json={"username": "treasury", "password": "Treasury@123"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert data["user"]["username"] == "treasury"
        assert data["user"]["role"] == "treasury_officer"
        assert "Priya Singh" in data["user"]["full_name"]

        # Decode and verify JWT claims
        token = data["access_token"]
        claims = decode_access_token(token)
        assert claims["sub"] == "treasury"
        assert claims["role"] == "treasury_officer"
        assert "exp" in claims
        assert "iat" in claims


def test_login_invalid_password_returns_401():
    """Verify that submitting an incorrect password returns 401 Unauthorized."""
    with TestClient(app) as client:
        response = client.post(
            "/auth/login",
            json={"username": "treasury", "password": "IncorrectPassword999!"}
        )
        assert response.status_code == 401
        assert "Invalid username or password" in response.json()["detail"]


def test_login_nonexistent_user_returns_401():
    """Verify that submitting a non-existent username returns 401 Unauthorized."""
    with TestClient(app) as client:
        response = client.post(
            "/auth/login",
            json={"username": "unknown_intruder", "password": "SomePassword123"}
        )
        assert response.status_code == 401


# ============================================================================
# Phase 12 -- Stage 12.3: Route Protection & Role-Based Security Verification
# ============================================================================

def test_unauthenticated_predict_rejected_with_401():
    """Verify that calling POST /predict without an Authorization header returns 401."""
    with TestClient(app) as client:
        response = client.post("/predict", json=SAMPLE_VALID_PAYLOAD)
        assert response.status_code == 401
        assert "Authentication token required" in response.json()["detail"]


def test_auditor_predict_rejected_with_403():
    """Verify that an Auditor token calling POST /predict is rejected with 403 Forbidden."""
    with TestClient(app) as client:
        auditor_headers = get_auth_headers(client, "auditor", "Auditor@123")
        response = client.post("/predict", json=SAMPLE_VALID_PAYLOAD, headers=auditor_headers)
        assert response.status_code == 403
        assert "lacks permission" in response.json()["detail"]


def test_auditor_can_view_history_200():
    """Verify that an Auditor role CAN read historical audit logs via GET /history."""
    with TestClient(app) as client:
        auditor_headers = get_auth_headers(client, "auditor", "Auditor@123")
        response = client.get("/history", headers=auditor_headers)
        assert response.status_code == 200
        assert isinstance(response.json(), list)


def test_auditor_reconcile_rejected_with_403():
    """Verify that an Auditor role is forbidden from reconciling post-day actuals."""
    with TestClient(app) as client:
        auditor_headers = get_auth_headers(client, "auditor", "Auditor@123")
        response = client.post(
            "/history/1/reconcile",
            json={"actual_demand_inr": 15000000.0},
            headers=auditor_headers
        )
        assert response.status_code == 403
        assert "lacks permission" in response.json()["detail"]


def test_auth_me_returns_profile():
    """Verify that GET /auth/me returns the authenticated user identity and role."""
    with TestClient(app) as client:
        treasury_headers = get_auth_headers(client, "treasury", "Treasury@123")
        response = client.get("/auth/me", headers=treasury_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["username"] == "treasury"
        assert data["role"] == "treasury_officer"
        assert "Priya Singh" in data["full_name"]




