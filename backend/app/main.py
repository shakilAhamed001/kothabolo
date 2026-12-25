"""Starts the KothaBolo backend."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import system
from app.core.config import Settings, get_settings
from app.core.errors import add_error_handlers
from app.core.version import SERVICE_NAME, VERSION


def create_app(settings: Settings) -> FastAPI:
    # The interactive API pages are useful on your PC but are switched off on the live server.
    show_docs = settings.environment != "production"
    app = FastAPI(
        title=SERVICE_NAME,
        version=VERSION,
        docs_url="/docs" if show_docs else None,
        redoc_url=None,
        openapi_url="/openapi.json" if show_docs else None,
    )
    app.state.settings = settings
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )
    add_error_handlers(app)
    app.include_router(system.router, prefix="/api/v1")
    return app


app = create_app(get_settings())
