from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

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
    model_config = ConfigDict(from_attributes=True)

    id: int
    url: str
    title: str | None
    status: str
    owner_id: int
    created_at: datetime
    updated_at: datetime
