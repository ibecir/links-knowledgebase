from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, field_validator

from app.services.users import is_valid_email, normalize_email


class SessionRequest(BaseModel):
    email: str

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        email = normalize_email(value)
        if not is_valid_email(email):
            raise ValueError("Invalid email")
        return email


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    created_at: datetime


class SessionResponse(BaseModel):
    """What sign-in returns: the token to send as `Authorization: Bearer <token>`, and the user."""

    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: UserRead
