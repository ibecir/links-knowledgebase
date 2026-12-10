from datetime import UTC, datetime, timedelta

import jwt
import pytest

from app.config import settings
from app.models import User
from app.services.auth import ALGORITHM, create_access_token


def me(client, headers=None):
    return client.get("/api/session/me", headers=headers or {})


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def assert_401(response, detail):
    assert response.status_code == 401
    assert response.json() == {"detail": detail}
    assert response.headers["WWW-Authenticate"] == "Bearer"


def test_valid_token_returns_the_user(client):
    signed_in = client.post("/api/session", json={"email": "ana@example.com"}).json()

    response = me(client, bearer(signed_in["access_token"]))

    assert response.status_code == 200
    assert response.json() == signed_in["user"]


@pytest.mark.parametrize(
    "headers",
    [{}, {"Authorization": ""}, {"Authorization": "Bearer"}, {"Authorization": "Basic YW5hOnB3"}],
)
def test_missing_token_is_401(client, headers):
    assert_401(me(client, headers), "Not authenticated")


def test_old_email_header_is_not_accepted(client):
    assert_401(me(client, {"X-User-Email": "ana@example.com"}), "Not authenticated")


@pytest.mark.parametrize("token", ["nope", "a.b.c", "Bearer x"])
def test_malformed_token_is_401(client, token):
    assert_401(me(client, bearer(token)), "Invalid or expired token")


def make_token(claims, secret=None):
    return jwt.encode(claims, secret or settings.jwt_secret, algorithm=ALGORITHM)


def test_token_signed_with_another_secret_is_401(client, db):
    user = User(email="ana@example.com")
    db.add(user)
    db.flush()
    token = make_token({"sub": str(user.id), "exp": datetime.now(UTC) + timedelta(days=1)}, secret="x" * 32)

    assert_401(me(client, bearer(token)), "Invalid or expired token")


def test_expired_token_is_401(client, db):
    user = User(email="ana@example.com")
    db.add(user)
    db.flush()
    token = create_access_token(user, now=datetime.now(UTC) - timedelta(days=settings.jwt_expire_days, seconds=1))

    assert_401(me(client, bearer(token)), "Invalid or expired token")


@pytest.mark.parametrize("sub", [None, "abc", "0", "99999999999"])
def test_token_with_a_bad_subject_is_401(client, sub):
    claims = {"exp": datetime.now(UTC) + timedelta(days=1)}
    if sub is not None:
        claims["sub"] = sub

    assert_401(me(client, bearer(make_token(claims))), "Invalid or expired token")


def test_token_for_a_deleted_user_is_401(client, db):
    user = User(email="ana@example.com")
    db.add(user)
    db.flush()
    token = create_access_token(user)
    db.delete(user)
    db.flush()

    assert_401(me(client, bearer(token)), "Invalid or expired token")


def test_token_does_not_create_users(client, db):
    token = make_token({"sub": "2147483647", "exp": datetime.now(UTC) + timedelta(days=1)})

    assert_401(me(client, bearer(token)), "Invalid or expired token")
    assert db.get(User, 2147483647) is None
