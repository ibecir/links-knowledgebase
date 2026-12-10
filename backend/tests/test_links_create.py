import pytest

ANA = {"X-User-Email": "ana@example.com"}


def create(client, body, headers=ANA):
    return client.post("/api/links", json=body, headers=headers)


def test_create_link_returns_201_and_pending(client):
    response = create(client, {"url": "https://example.com", "title": "Example"})

    assert response.status_code == 201
    body = response.json()
    assert body["url"] == "https://example.com"
    assert body["title"] == "Example"
    assert body["status"] == "pending"
    assert isinstance(body["id"], int)
    assert body["created_at"] and body["updated_at"]


def test_link_is_owned_by_the_caller(client):
    me = client.get("/api/session/me", headers=ANA).json()

    response = create(client, {"url": "https://example.com"})

    assert response.json()["owner_id"] == me["id"]


def test_title_is_optional(client):
    response = create(client, {"url": "https://example.com"})

    assert response.status_code == 201
    assert response.json()["title"] is None


def test_url_is_trimmed_but_otherwise_kept_as_typed(client):
    response = create(client, {"url": "  https://Example.COM/Path?q=1  "})

    assert response.status_code == 201
    assert response.json()["url"] == "https://Example.COM/Path?q=1"


def test_title_is_trimmed_and_blank_becomes_null(client):
    assert create(client, {"url": "https://a.example", "title": "  Hello  "}).json()["title"] == "Hello"
    assert create(client, {"url": "https://b.example", "title": "   "}).json()["title"] is None


def test_status_in_the_body_is_ignored(client):
    response = create(client, {"url": "https://example.com", "status": "ready"})

    assert response.status_code == 201
    assert response.json()["status"] == "pending"


@pytest.mark.parametrize(
    "url",
    [
        "",
        "   ",
        "example.com",
        "ftp://example.com",
        "javascript:alert(1)",
        "https://",
        "http:///path",
        "https://exa mple.com",
        "http://[::1",
        "https://example.com/" + "a" * 2030,
    ],
)
def test_invalid_url_is_rejected(client, url):
    response = create(client, {"url": url})

    assert response.status_code == 422
    assert response.json()["detail"] == "Validation error"


def test_url_of_2048_characters_is_accepted(client):
    url = "https://example.com/" + "a" * (2048 - len("https://example.com/"))

    assert create(client, {"url": url}).status_code == 201


def test_uppercase_scheme_is_accepted(client):
    assert create(client, {"url": "HTTPS://example.com"}).status_code == 201


def test_missing_url_is_rejected(client):
    response = create(client, {"title": "No URL"})

    assert response.status_code == 422


def test_title_over_500_characters_is_rejected(client):
    assert create(client, {"url": "https://example.com", "title": "a" * 500}).status_code == 201
    assert create(client, {"url": "https://example.com", "title": "a" * 501}).status_code == 422


def test_create_without_header_is_rejected(client):
    response = create(client, {"url": "https://example.com"}, headers={})

    assert response.status_code == 400
    assert response.json() == {"detail": "X-User-Email header is required"}


def test_create_with_invalid_header_is_rejected(client):
    response = create(client, {"url": "https://example.com"}, headers={"X-User-Email": "bad"})

    assert response.status_code == 422
