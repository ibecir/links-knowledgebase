import pytest
from sqlalchemy import func, select

from app.models import User


def sign_in(client, email):
    return client.post("/api/session", json={"email": email})


def test_sign_in_creates_a_new_user(client):
    response = sign_in(client, "ana@example.com")

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "ana@example.com"
    assert isinstance(body["id"], int)
    assert body["created_at"]


def test_sign_in_again_returns_the_same_user(client):
    first = sign_in(client, "ana@example.com").json()

    response = sign_in(client, "ana@example.com")

    assert response.status_code == 200
    assert response.json() == first


def test_email_is_trimmed_and_lowercased(client, db):
    first = sign_in(client, "ana@example.com").json()

    response = sign_in(client, "  Ana@Example.COM ")

    assert response.status_code == 200
    assert response.json()["id"] == first["id"]
    assert response.json()["email"] == "ana@example.com"
    assert db.scalar(select(func.count()).select_from(User).where(User.email.ilike("ana@example.com"))) == 1


@pytest.mark.parametrize(
    "email",
    ["", "   ", "nope", "ana@", "@example.com", "ana@example", "a na@example.com", "a@b@c.com", "a" * 310 + "@example.com"],
)
def test_invalid_email_is_rejected(client, email):
    response = sign_in(client, email)

    assert response.status_code == 422
    assert response.json()["detail"] == "Validation error"


def test_missing_email_is_rejected(client):
    response = client.post("/api/session", json={})

    assert response.status_code == 422
    assert response.json()["detail"] == "Validation error"
