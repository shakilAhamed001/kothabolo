from fastapi import APIRouter, HTTPException, Request

from app.core.config import Settings
from app.core.version import SERVICE_NAME, VERSION
from app.schemas.errors import ErrorResponse
from app.schemas.system import HealthResponse, SetupItem, SetupResponse

router = APIRouter(tags=["System"])


@router.get("/health", summary="Is the backend running?")
def read_health() -> HealthResponse:
    return HealthResponse(status="ok", service=SERVICE_NAME, version=VERSION)


@router.get(
    "/setup",
    summary="Which keys are still missing? (development only)",
    responses={404: {"model": ErrorResponse, "description": "Hidden outside development"}},
)
def read_setup(request: Request) -> SetupResponse:
    """Names the missing settings. It never returns a key, and it is hidden in production."""
    settings: Settings = request.app.state.settings
    if settings.environment == "production":
        raise HTTPException(404, "Not Found")

    def item(id: str, name: str, phase: int, values: dict[str, object]) -> SetupItem:
        missing = [key for key, value in values.items() if not value]
        return SetupItem(
            id=id, name=name, keys_added=not missing, missing=missing, needed_in_phase=phase
        )

    return SetupResponse(
        items=[
            item(
                "supabase",
                "Supabase (database and login)",
                3,
                {
                    "SUPABASE_URL": settings.supabase_url,
                    "SUPABASE_PUBLISHABLE_KEY": settings.supabase_publishable_key,
                    "SUPABASE_SECRET_KEY": settings.supabase_secret_key,
                },
            ),
            item("openai", "OpenAI (the AI tutor)", 4, {"OPENAI_API_KEY": settings.openai_api_key}),
        ]
    )
