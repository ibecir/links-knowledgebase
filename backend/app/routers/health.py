from fastapi import APIRouter, Response, status

from app.routers.deps import DbSession
from app.schemas.health import HealthResponse
from app.services.health import database_is_up

router = APIRouter(tags=["health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    responses={503: {"model": HealthResponse, "description": "Database unavailable"}},
)
def health(response: Response, db: DbSession) -> HealthResponse:
    if database_is_up(db):
        return HealthResponse(status="ok", database="ok")
    response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return HealthResponse(status="error", database="unavailable")
