from fastapi.testclient import TestClient
from api.main import app

client = TestClient(app)


def test_root_endpoint():
    """Verify that root endpoint returns service identification and 200 OK."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "P136 ATM Cash Demand Predictor API"
    assert data["status"] == "online"
    assert "documentation" in data


def test_health_endpoint():
    """Verify health check returns 200 OK and healthy status."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["model_artifact_available"] is True
    assert data["metadata_available"] is True


def test_metadata_endpoint():
    """Verify model metadata endpoint returns correct feature schema."""
    response = client.get("/metadata")
    assert response.status_code == 200
    data = response.json()
    assert data["feature_count"] == 16
    assert "lag_1" in data["all_feature_order"]
    assert "test_performance" in data
