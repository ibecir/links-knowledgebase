from app.config import settings

PREFLIGHT_HEADERS = {"Access-Control-Request-Method": "GET"}


def test_preflight_from_frontend_origin_is_allowed(client):
    origin = settings.cors_origin_list[0]

    response = client.options("/api/health", headers={"Origin": origin, **PREFLIGHT_HEADERS})

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin


def test_preflight_from_unknown_origin_is_not_allowed(client):
    response = client.options(
        "/api/health", headers={"Origin": "http://evil.example", **PREFLIGHT_HEADERS}
    )

    assert "access-control-allow-origin" not in response.headers
