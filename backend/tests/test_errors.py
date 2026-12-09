from fastapi import APIRouter
from fastapi.testclient import TestClient

from app.main import app


def test_unknown_route_returns_json_404(client):
    response = client.get("/api/does-not-exist")

    assert response.status_code == 404
    assert response.headers["content-type"] == "application/json"
    assert response.json() == {"detail": "Not Found"}


def test_wrong_method_returns_json_405(client):
    response = client.post("/api/health")

    assert response.status_code == 405
    assert response.json() == {"detail": "Method Not Allowed"}


def test_unexpected_error_returns_json_500_without_traceback():
    router = APIRouter()

    @router.get("/__boom")
    def boom():
        raise RuntimeError("secret internal details")

    app.include_router(router, prefix="/api")
    try:
        with TestClient(app, raise_server_exceptions=False) as client:
            response = client.get("/api/__boom")
    finally:
        app.router.routes = [r for r in app.router.routes if getattr(r, "path", "") != "/api/__boom"]

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal server error"}
    assert "secret internal details" not in response.text
    assert "Traceback" not in response.text
