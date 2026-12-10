from datetime import datetime
from typing import TYPE_CHECKING, Literal

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

if TYPE_CHECKING:
    from app.models import Link

from app.services.links import MAX_TITLE_LENGTH, is_valid_url, normalize_title, normalize_url


def _check_url(value: str) -> str:
    url = normalize_url(value)
    if not is_valid_url(url):
        raise ValueError("Invalid URL: use an http(s) URL with a host, up to 2048 characters")
    return url


def _check_title(value: str | None) -> str | None:
    title = normalize_title(value)
    if title is not None and len(title) > MAX_TITLE_LENGTH:
        raise ValueError(f"Title must be at most {MAX_TITLE_LENGTH} characters")
    return title


class LinkCreate(BaseModel):
    url: str
    title: str | None = None

    @field_validator("url")
    @classmethod
    def check_url(cls, value: str) -> str:
        return _check_url(value)

    @field_validator("title")
    @classmethod
    def check_title(cls, value: str | None) -> str | None:
        return _check_title(value)


class LinkUpdate(BaseModel):
    """A partial update: only the fields that are sent change. `title: null` clears the title."""

    url: str | None = None
    title: str | None = None

    @field_validator("url")
    @classmethod
    def check_url(cls, value: str | None) -> str:
        if value is None:
            raise ValueError("URL cannot be null")
        return _check_url(value)

    @field_validator("title")
    @classmethod
    def check_title(cls, value: str | None) -> str | None:
        return _check_title(value)

    @model_validator(mode="after")
    def require_a_change(self) -> "LinkUpdate":
        if not self.model_fields_set & {"url", "title"}:
            raise ValueError("Send at least one of url or title")
        return self


class LinkRead(BaseModel):
    """A link as the caller sees it: with its owner's email and the caller's permission."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    url: str
    title: str | None
    status: str
    owner_id: int
    owner_email: str
    permission: Literal["owner", "edit", "view"]
    created_at: datetime
    updated_at: datetime

    @classmethod
    def of(cls, link: "Link", permission: str) -> "LinkRead":
        return cls(
            id=link.id,
            url=link.url,
            title=link.title,
            status=link.status,
            owner_id=link.owner_id,
            owner_email=link.owner.email,
            permission=permission,
            created_at=link.created_at,
            updated_at=link.updated_at,
        )
