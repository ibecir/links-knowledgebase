from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator

from app.services.links import MAX_TITLE_LENGTH, is_valid_url, normalize_title, normalize_url


class LinkCreate(BaseModel):
    url: str
    title: str | None = None

    @field_validator("url")
    @classmethod
    def check_url(cls, value: str) -> str:
        url = normalize_url(value)
        if not is_valid_url(url):
            raise ValueError("Invalid URL: use an http(s) URL with a host, up to 2048 characters")
        return url

    @field_validator("title")
    @classmethod
    def check_title(cls, value: str | None) -> str | None:
        title = normalize_title(value)
        if title is not None and len(title) > MAX_TITLE_LENGTH:
            raise ValueError(f"Title must be at most {MAX_TITLE_LENGTH} characters")
        return title


class LinkRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    url: str
    title: str | None
    status: str
    owner_id: int
    created_at: datetime
    updated_at: datetime
