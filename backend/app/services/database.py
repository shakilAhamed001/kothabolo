"""Talks to the Supabase database through its REST interface (PostgREST).

Two ways in, on purpose:
- as_student(token) reads with the student's own login, so the database itself refuses rows
  that belong to someone else.
- server uses the secret key, which ignores those rules. It is for writing only, and every
  call must say which user_id it is about.
"""

from typing import Any

import httpx2 as httpx

from app.core.config import Settings
from app.core.errors import AppError, logger

Row = dict[str, Any]


class DatabaseError(Exception):
    def __init__(self, status: int, code: str, message: str):
        super().__init__(f"{status} {code}: {message}")
        self.status = status
        self.code = code

    @property
    def tables_missing(self) -> bool:
        # PostgREST's codes for a table or a function that does not exist.
        return self.code in ("PGRST205", "PGRST202", "42P01")


class Connection:
    def __init__(self, http: httpx.AsyncClient, headers: dict[str, str]):
        self._http = http
        self._headers = headers

    async def _send(self, method: str, path: str, *, prefer: str = "", **kwargs) -> Any:
        headers = {**self._headers, **({"Prefer": prefer} if prefer else {})}
        try:
            response = await self._http.request(
                method, f"/rest/v1/{path}", headers=headers, **kwargs
            )
        except httpx.HTTPError as error:
            logger.error("Could not reach Supabase: %s", type(error).__name__)
            raise AppError(
                503, "database_offline", "KothaBolo cannot reach its database. Please try again."
            ) from error
        if response.is_error:
            body = {}
            if "json" in response.headers.get("content-type", ""):
                body = response.json()
            raise DatabaseError(
                response.status_code, str(body.get("code", "")), str(body.get("message", ""))
            )
        return response.json() if response.content else None

    async def select(self, table: str, **filters: Any) -> list[Row]:
        """Filters use PostgREST words, for example level="eq.beginner", order="day.desc"."""
        return await self._send("GET", table, params=filters)

    async def one(self, table: str, **filters: Any) -> Row | None:
        rows = await self.select(table, **filters, limit=1)
        return rows[0] if rows else None

    async def insert(
        self, table: str, rows: Row | list[Row], *, on_conflict: str = "", merge: bool = False
    ) -> list[Row]:
        """With on_conflict, rows that already exist are skipped, or updated if merge is true."""
        prefer = "return=representation"
        params = {}
        if on_conflict:
            params["on_conflict"] = on_conflict
            prefer += f",resolution={'merge' if merge else 'ignore'}-duplicates"
        return await self._send("POST", table, json=rows, params=params, prefer=prefer)

    async def update(self, table: str, values: Row, **filters: Any) -> list[Row]:
        assert filters, "An update without filters would change every row."
        return await self._send(
            "PATCH", table, json=values, params=filters, prefer="return=representation"
        )

    async def delete(self, table: str, **filters: Any) -> list[Row]:
        assert filters, "A delete without filters would remove every row."
        return await self._send("DELETE", table, params=filters, prefer="return=representation")

    async def call(self, function: str, **arguments: Any) -> Any:
        return await self._send("POST", f"rpc/{function}", json=arguments)


class Supabase:
    def __init__(self, settings: Settings):
        self.url = settings.supabase_url or ""
        self.public_key = settings.supabase_publishable_key or ""
        secret = settings.supabase_secret_key
        self._secret_key = secret.get_secret_value() if secret else ""
        self.ready = bool(self.url and self.public_key and self._secret_key)
        self.http = httpx.AsyncClient(base_url=self.url or "http://not-configured", timeout=15)
        self.server = Connection(self.http, self._key_headers(self._secret_key))
        self._tables_seen = False

    @staticmethod
    def _key_headers(key: str) -> dict[str, str]:
        # Older Supabase keys are tokens (they start with "eyJ") and must be sent twice.
        return {"apikey": key, **({"Authorization": f"Bearer {key}"} if key[:3] == "eyJ" else {})}

    def as_student(self, token: str) -> Connection:
        headers = {"apikey": self.public_key, "Authorization": f"Bearer {token}"}
        return Connection(self.http, headers)

    async def require_tables(self) -> None:
        """Raises an error if setup.sql has not been run yet. Asks only until it has been."""
        if self._tables_seen:
            return
        try:
            await self.server.select("daily_challenges", select="id", limit=1)
        except DatabaseError as error:
            if error.tables_missing:
                raise
            logger.error("Could not check the tables: %s", error)
            return
        self._tables_seen = True

    async def user_from_token(self, token: str) -> Row | None:
        """Asks Supabase itself who a token belongs to."""
        response = await self.http.get(
            "/auth/v1/user", headers={"apikey": self.public_key, "Authorization": f"Bearer {token}"}
        )
        return response.json() if response.is_success else None

    async def signing_keys(self) -> list[Row]:
        response = await self.http.get("/auth/v1/.well-known/jwks.json")
        response.raise_for_status()
        return response.json()["keys"]

    async def delete_user(self, user_id: str) -> None:
        response = await self.http.delete(
            f"/auth/v1/admin/users/{user_id}", headers=self._key_headers(self._secret_key)
        )
        # 404 means that it is already gone, which is what was asked for.
        if response.is_error and response.status_code != 404:
            raise DatabaseError(response.status_code, "delete_user", "Could not delete the account")
