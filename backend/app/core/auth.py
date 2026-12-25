"""Finds out who is asking, from the login token that Supabase gave the student."""

import time
from dataclasses import dataclass
from typing import Annotated

import httpx2 as httpx
import jwt
from fastapi import Depends, Request

from app.core.errors import AppError
from app.services.database import Connection, Supabase

ALGORITHMS = ["ES256", "RS256", "EdDSA"]
# Supabase asks everyone to keep its keys for at most ten minutes, so changes are noticed.
KEYS_LAST_SECONDS = 600
# An unknown key may be brand new, so look again, but not on every bad request.
RETRY_SECONDS = 30


@dataclass(frozen=True)
class Student:
    id: str
    # Reads with this connection can only see this student's rows.
    db: Connection


class TokenChecker:
    def __init__(self, supabase: Supabase):
        self._supabase = supabase
        self._keys: dict[str, jwt.PyJWK] = {}
        self._loaded_at = float("-inf")

    async def _key(self, key_id: str) -> jwt.PyJWK | None:
        age = time.monotonic() - self._loaded_at
        if age > KEYS_LAST_SECONDS or (key_id not in self._keys and age > RETRY_SECONDS):
            keys = await self._supabase.signing_keys()
            self._keys = {key["kid"]: jwt.PyJWK(key) for key in keys if "kid" in key}
            self._loaded_at = time.monotonic()
        return self._keys.get(key_id)

    async def user_id(self, token: str) -> str | None:
        header = jwt.get_unverified_header(token)
        if header.get("alg") not in ALGORITHMS:
            # Older projects sign tokens with a shared secret, so only Supabase can check them.
            user = await self._supabase.user_from_token(token)
            return user["id"] if user else None
        key = await self._key(header.get("kid", ""))
        if not key:
            return None
        claims = jwt.decode(
            token,
            key,
            algorithms=ALGORITHMS,
            audience="authenticated",
            issuer=f"{self._supabase.url}/auth/v1",
            options={"require": ["exp", "sub"]},
            # The clock of a home PC is often a little wrong.
            leeway=60,
        )
        return claims["sub"]


async def current_student(request: Request) -> Student:
    supabase: Supabase = request.app.state.supabase
    if not supabase.ready:
        raise AppError(503, "not_set_up", "KothaBolo is not connected to its database yet.")
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    user_id = None
    if scheme.lower() == "bearer" and token:
        try:
            user_id = await request.app.state.tokens.user_id(token)
        except jwt.PyJWTError:
            user_id = None
        except httpx.HTTPError as error:
            raise AppError(
                503, "login_offline", "KothaBolo cannot check your login. Please try again."
            ) from error
    if not user_id:
        raise AppError(401, "not_logged_in", "Please log in again.")
    request.app.state.rate_limiter.check(user_id)
    return Student(id=user_id, db=supabase.as_student(token))


CurrentStudent = Annotated[Student, Depends(current_student)]
