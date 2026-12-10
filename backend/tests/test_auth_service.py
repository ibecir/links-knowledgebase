from datetime import UTC, datetime, timedelta

import jwt

from app.config import settings
from app.models import User
from app.services.auth import ALGORITHM, create_access_token, read_user_id


def test_token_round_trip():
    user = User(id=42, email="ana@example.com")

    assert read_user_id(create_access_token(user)) == 42


def test_token_claims():
    now = datetime(2026, 1, 1, 12, 0, tzinfo=UTC)
    user = User(id=42, email="ana@example.com")

    claims = jwt.decode(
        create_access_token(user, now=now),
        settings.jwt_secret,
        algorithms=[ALGORITHM],
        options={"verify_exp": False},
    )

    assert claims["sub"] == "42"
    assert claims["email"] == "ana@example.com"
    assert claims["iat"] == int(now.timestamp())
    assert claims["exp"] == int((now + timedelta(days=7)).timestamp())


def test_expired_token_is_rejected():
    user = User(id=42, email="ana@example.com")
    token = create_access_token(user, now=datetime.now(UTC) - timedelta(days=8))

    assert read_user_id(token) is None


def test_garbage_is_rejected():
    assert read_user_id("not-a-token") is None


def test_unsigned_token_is_rejected():
    token = jwt.encode({"sub": "42", "exp": datetime.now(UTC) + timedelta(days=1)}, key=None, algorithm="none")

    assert read_user_id(token) is None
