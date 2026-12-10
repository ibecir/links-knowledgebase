from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

from app.schemas.team import MemberRead
from app.services.users import is_valid_email, normalize_email

SharePermission = Literal["view", "edit"]


class ShareCreate(BaseModel):
    """Share with a person (`email`) or a team (`team_id`): exactly one of the two."""

    email: str | None = None
    team_id: int | None = None
    permission: SharePermission

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str | None) -> str | None:
        if value is None:
            return None
        email = normalize_email(value)
        if not is_valid_email(email):
            raise ValueError("Invalid email")
        return email

    @model_validator(mode="after")
    def exactly_one_target(self) -> "ShareCreate":
        if (self.email is None) == (self.team_id is None):
            raise ValueError("Send exactly one of email or team_id")
        return self


class ShareUpdate(BaseModel):
    permission: SharePermission


class TeamBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class ShareRead(BaseModel):
    """One share. Exactly one of `user` and `team` is set."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    link_id: int
    permission: SharePermission
    created_at: datetime
    user: MemberRead | None
    team: TeamBrief | None
