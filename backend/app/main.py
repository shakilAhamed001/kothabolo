"""Starts the KothaBolo backend."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import (
    account,
    challenges,
    conversations,
    grammar,
    progress,
    pronunciation,
    system,
    vocabulary,
)
from app.core.auth import TokenChecker
from app.core.body_size import LimitBodySize
from app.core.config import Settings, get_settings
from app.core.errors import CatchUnexpectedErrors, add_error_handlers, error_response
from app.core.rate_limit import RateLimiter
from app.core.version import SERVICE_NAME, VERSION
from app.schemas.errors import ErrorResponse
from app.services.ai import Tutor
from app.services.conversations import Conversations
from app.services.database import DatabaseError, Supabase
from app.services.plans import Usage


async def handle_database_error(_: Request, error: DatabaseError) -> JSONResponse:
    if not error.tables_missing:
        raise error
    message = (
        "KothaBolo's database tables are missing. Follow “Create the tables” in README.md, "
        "then try again."
    )
    return error_response(503, "tables_missing", message)


def create_app(settings: Settings) -> FastAPI:
    supabase = Supabase(settings)
    tutor = Tutor(settings)
    usage = Usage(supabase, settings.limits_timezone)
    talks = Conversations(supabase, tutor, usage)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        if supabase.ready:
            await talks.resume_timers()
        yield
        await talks.close()
        await tutor.close()
        await supabase.http.aclose()

    # The interactive API pages are useful on your PC but are switched off on the live server.
    show_docs = settings.environment != "production"
    app = FastAPI(
        title=SERVICE_NAME,
        version=VERSION,
        docs_url="/docs" if show_docs else None,
        redoc_url=None,
        openapi_url="/openapi.json" if show_docs else None,
        lifespan=lifespan,
    )
    app.state.settings = settings
    app.state.supabase = supabase
    app.state.tutor = tutor
    app.state.usage = usage
    app.state.conversations = talks
    app.state.tokens = TokenChecker(supabase)
    app.state.rate_limiter = RateLimiter()

    # The last one added is the outermost. CORS must stay last, so that a browser can read every
    # answer, errors too.
    app.add_middleware(CatchUnexpectedErrors)
    app.add_middleware(LimitBodySize)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
        max_age=3600,
    )
    add_error_handlers(app)
    app.add_exception_handler(DatabaseError, handle_database_error)

    problem = {"model": ErrorResponse}
    api = APIRouter(prefix="/api/v1", responses={"4XX": problem, "5XX": problem})
    for module in (
        system,
        account,
        conversations,
        grammar,
        vocabulary,
        pronunciation,
        challenges,
        progress,
    ):
        api.include_router(module.router)
    app.include_router(api)
    return app


app = create_app(get_settings())
