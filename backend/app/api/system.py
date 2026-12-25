from fastapi import APIRouter

from app.api.deps import AiTutor, AppSettings, Database
from app.core.errors import AppError
from app.core.version import SERVICE_NAME, VERSION
from app.schemas.errors import ErrorResponse
from app.schemas.system import HealthResponse, SetupItem, SetupResponse
from app.services.ai import Tutor
from app.services.database import DatabaseError, Supabase

router = APIRouter(tags=["System"])


@router.get("/health", summary="Is the backend running?")
def read_health() -> HealthResponse:
    return HealthResponse(status="ok", service=SERVICE_NAME, version=VERSION)


async def _check_supabase(database: Supabase) -> tuple[str, str]:
    try:
        rows = await database.server.select("daily_challenges", select="id", limit=1)
        await database.signing_keys()
        # Visitors may not read this table. A refusal from the database itself (42501) proves
        # that the publishable key works. A refusal without that code comes from the door.
        visitor = await database.http.get(
            "/rest/v1/daily_challenges?limit=1", headers={"apikey": database.public_key}
        )
    except DatabaseError as error:
        # PostgREST codes for "this table does not exist".
        if error.code in ("PGRST205", "42P01"):
            return "tables_missing", "The keys work, but the database tables are not there yet."
        if error.status in (401, 403):
            return "problem", "Supabase did not accept SUPABASE_SECRET_KEY."
        return "problem", f"Supabase answered with error {error.status}."
    except AppError:
        return "problem", "Supabase could not be reached. Check SUPABASE_URL."
    except Exception:
        return "problem", "Supabase login could not be reached. Check SUPABASE_URL."
    if visitor.is_error and "42501" not in visitor.text:
        return "problem", "Supabase did not accept SUPABASE_PUBLISHABLE_KEY."
    if not rows:
        return "tables_missing", "The tables are there, but the content is missing."
    return "working", "Tested just now."


async def _check_openai(tutor: Tutor) -> tuple[str, str]:
    problem = await tutor.test_key()
    return ("problem", problem) if problem else ("working", "OpenAI accepts the key.")


@router.get(
    "/setup",
    summary="Do the keys work? (development only)",
    responses={404: {"model": ErrorResponse, "description": "Hidden outside development"}},
)
async def read_setup(settings: AppSettings, database: Database, tutor: AiTutor) -> SetupResponse:
    """Tests the connections. It never returns a key, and it is hidden in production."""
    if settings.environment == "production":
        raise AppError(404, "not_found", "Not Found")

    async def item(id: str, name: str, values: dict, check) -> SetupItem:
        missing = [key for key, value in values.items() if not value]
        status, message = ("keys_missing", "") if missing else await check()
        return SetupItem(id=id, name=name, status=status, missing=missing, message=message)

    return SetupResponse(
        items=[
            await item(
                "supabase",
                "Supabase (database and login)",
                {
                    "SUPABASE_URL": settings.supabase_url,
                    "SUPABASE_PUBLISHABLE_KEY": settings.supabase_publishable_key,
                    "SUPABASE_SECRET_KEY": settings.supabase_secret_key,
                },
                lambda: _check_supabase(database),
            ),
            await item(
                "openai",
                "OpenAI (the AI tutor)",
                {"OPENAI_API_KEY": settings.openai_api_key},
                lambda: _check_openai(tutor),
            ),
        ]
    )
