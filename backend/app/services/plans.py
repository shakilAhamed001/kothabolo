"""Plans, daily limits and usage. The backend decides these, never the website or the app."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import UTC, date, datetime
from typing import Literal
from zoneinfo import ZoneInfo

from app.core.errors import AppError
from app.services.database import Row, Supabase

Kind = Literal["messages", "voice_seconds", "checks"]

# Starting values. Change them once you know your real costs (see docs/ACCOUNTS.md).
LIMITS: dict[str, dict[Kind, int]] = {
    "free": {"messages": 40, "voice_seconds": 5 * 60, "checks": 15},
    "pro": {"messages": 300, "voice_seconds": 30 * 60, "checks": 100},
    "premium": {"messages": 1000, "voice_seconds": 60 * 60, "checks": 300},
}

USED_UP: dict[Kind, str] = {
    "messages": "You have used all of today's messages. They come back tomorrow.",
    "voice_seconds": "You have used all of today's live voice time. It comes back tomorrow.",
    "checks": "You have used all of today's checks. They come back tomorrow.",
}


def current_plan(subscription: Row | None, now: datetime | None = None) -> str:
    """A paid plan counts only until the end of the time that was paid for."""
    if not subscription or subscription["plan"] == "free":
        return "free"
    end = subscription["current_period_end"]
    if not end or datetime.fromisoformat(end) <= (now or datetime.now(UTC)):
        return "free"
    return subscription["plan"]


class Usage:
    def __init__(self, supabase: Supabase, timezone: str):
        self._server = supabase.server
        self._timezone = ZoneInfo(timezone)

    def today(self) -> date:
        return self.day_of(datetime.now(UTC))

    def day_of(self, moment: datetime) -> date:
        return moment.astimezone(self._timezone).date()

    async def overview(self, user_id: str) -> tuple[str, dict[Kind, int], dict[Kind, int]]:
        """Returns the plan, its limits and what has been used today."""
        subscription = await self._server.one("subscriptions", user_id=f"eq.{user_id}")
        plan = current_plan(subscription)
        rows = await self._server.select(
            "usage_records", user_id=f"eq.{user_id}", day=f"eq.{self.today()}"
        )
        used = {row["kind"]: row["used"] for row in rows}
        limits = LIMITS[plan]
        return plan, limits, {kind: used.get(kind, 0) for kind in limits}

    async def take(self, user_id: str, kind: Kind, amount: int = 1) -> date:
        """Takes from today's allowance, or explains that it is used up. Returns the day."""
        _, limits, _ = await self.overview(user_id)
        day = self.today()
        taken = await self._server.call(
            "take_usage",
            p_user=user_id,
            p_day=str(day),
            p_kind=kind,
            p_amount=amount,
            p_limit=limits[kind],
        )
        if not taken:
            raise AppError(429, "limit_reached", USED_UP[kind])
        return day

    async def give_back(self, user_id: str, kind: Kind, amount: int, day: date) -> None:
        if amount > 0:
            await self._server.call(
                "return_usage", p_user=user_id, p_day=str(day), p_kind=kind, p_amount=amount
            )

    @asynccontextmanager
    async def spend(self, user_id: str, kind: Kind) -> AsyncIterator[None]:
        """Takes one use, and gives it back if the work inside fails."""
        day = await self.take(user_id, kind)
        try:
            yield
        except BaseException:
            await self.give_back(user_id, kind, 1, day)
            raise
