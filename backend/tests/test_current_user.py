from sqlalchemy import select

from app.models import User


def me(client, email=None):
    headers = {} if email is None else {"X-User-Email": email}
    return client.get("/api/session/me", headers=headers)


def test_missing_header_is_400(client):
    response = me(client)

    assert response.status_code == 400
    assert response.json() == {"detail": "X-User-Email header is required"}


def test_blank_header_is_400(client):
    response = me(client, "   ")

    assert response.status_code == 400
    assert response.json() == {"detail": "X-User-Email header is required"}


def test_invalid_header_is_422(client):
    response = me(client, "not-an-email")

    assert response.status_code == 422
    assert response.json() == {"detail": "Invalid email in X-User-Email header"}


def test_existing_user_is_returned(client):
    signed_in = client.post("/api/session", json={"email": "ana@example.com"}).json()

    response = me(client, "ANA@example.com")

    assert response.status_code == 200
    assert response.json() == signed_in


def test_unknown_valid_email_creates_the_user(client, db):
    response = me(client, "new.person@example.com")

    assert response.status_code == 200
    assert response.json()["email"] == "new.person@example.com"
    user = db.scalar(select(User).where(User.email == "new.person@example.com"))
    assert user is not None
    assert user.id == response.json()["id"]
