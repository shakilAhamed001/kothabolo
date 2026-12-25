"""The shared parts of the app that the endpoints use."""

from typing import Annotated

from fastapi import Depends, Request

from app.core.config import Settings
from app.services.ai import Tutor
from app.services.database import Connection, Supabase
from app.services.plans import Usage


def get_settings(request: Request) -> Settings:
    return request.app.state.settings


def get_supabase(request: Request) -> Supabase:
    return request.app.state.supabase


def get_server(request: Request) -> Connection:
    """The connection that ignores privacy rules. Always say whose rows you are changing."""
    return request.app.state.supabase.server


def get_tutor(request: Request) -> Tutor:
    return request.app.state.tutor


def get_usage(request: Request) -> Usage:
    return request.app.state.usage


AppSettings = Annotated[Settings, Depends(get_settings)]
Database = Annotated[Supabase, Depends(get_supabase)]
Server = Annotated[Connection, Depends(get_server)]
AiTutor = Annotated[Tutor, Depends(get_tutor)]
UsageLimits = Annotated[Usage, Depends(get_usage)]
