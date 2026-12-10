from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator

from app.services.teams import MAX_TEAM_NAME_LENGTH, normalize_team_name
from app.services.users import is_valid_email, normalize_email


def _check_name(value: str) -> str:
    name = normalize_team_name(value)
    if not name:
        raise ValueError("Team name cannot be blank")
    if len(name) > MAX_TEAM_NAME_LENGTH:
        raise ValueError(f"Team name must be at most {MAX_TEAM_NAME_LENGTH} characters")
    return name


class TeamCreate(BaseModel):
    name: str

    @field_validator("name")
    @classmethod
    def check_name(cls, value: str) -> str:
        return _check_name(value)


class TeamRename(TeamCreate):
    """The new name. It follows the same rules as a new team's name."""


class MemberAdd(BaseModel):
    """Who to add. Any valid email works; the user is created if they have never signed in."""

    email: str

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        email = normalize_email(value)
        if not is_valid_email(email):
            raise ValueError("Invalid email")
        return email


class MemberRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str


class TeamRead(BaseModel):
    """A team with its members (ordered by email). The owner is among them."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    owner_id: int
    created_at: datetime
    members: list[MemberRead]
