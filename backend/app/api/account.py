from typing import Annotated, Literal

from fastapi import APIRouter, Body

from app.api.deps import Database, Server, UsageLimits
from app.core.auth import CurrentStudent, Student
from app.core.errors import AppError
from app.schemas.account import (
    Me,
    PlanLimits,
    Preferences,
    PreferencesChange,
    ProfileChange,
    PublicConfig,
    SubscriptionInfo,
    UsageLine,
)
from app.services.learning import preferences
from app.services.plans import LIMITS, current_plan

router = APIRouter(tags=["Account"])


@router.get("/config", summary="What the apps need before a student logs in")
async def read_config(database: Database) -> PublicConfig:
    if not database.ready:
        raise AppError(503, "not_set_up", "KothaBolo is not connected to its database yet.")
    # Without the tables a new account would not work, so nobody can register before they exist.
    await database.require_tables()
    return PublicConfig(supabase_url=database.url, supabase_publishable_key=database.public_key)


async def _me(student: Student) -> Me:
    profile = await student.db.one("profiles", id=f"eq.{student.id}")
    settings = await preferences(student)
    subscription = await student.db.one("subscriptions", user_id=f"eq.{student.id}")
    return Me(
        id=student.id,
        display_name=profile["display_name"] if profile else "",
        preferences=Preferences(**settings),
        plan=current_plan(subscription),
    )


@router.get("/me", summary="The student's profile, settings and plan")
async def read_me(student: CurrentStudent) -> Me:
    return await _me(student)


@router.patch("/me", summary="Change the student's name")
async def change_profile(change: ProfileChange, student: CurrentStudent, server: Server) -> Me:
    values = {**change.model_dump(), "updated_at": "now"}
    await server.update("profiles", values, id=f"eq.{student.id}")
    return await _me(student)


@router.patch("/me/preferences", summary="Change settings")
async def change_preferences(
    change: PreferencesChange, student: CurrentStudent, server: Server
) -> Me:
    values = change.model_dump(exclude_unset=True)
    if values:
        await server.update(
            "user_preferences", {**values, "updated_at": "now"}, user_id=f"eq.{student.id}"
        )
    return await _me(student)


Confirm = Annotated[Literal["DELETE"], Body(embed=True, description="Must be the word DELETE")]


@router.delete(
    "/me/learning-data", status_code=204, summary="Delete all practice, keep the account"
)
async def delete_learning_data(confirm: Confirm, student: CurrentStudent, server: Server) -> None:
    await server.call("delete_learning_data", p_user=student.id)


@router.delete("/me", status_code=204, summary="Delete the account and everything in it")
async def delete_account(confirm: Confirm, student: CurrentStudent, database: Database) -> None:
    await database.delete_user(student.id)


@router.get("/subscription", summary="The plan, and what is left today")
async def read_subscription(student: CurrentStudent, usage: UsageLimits) -> SubscriptionInfo:
    plan, limits, used = await usage.overview(student.id)
    row = await student.db.one("subscriptions", user_id=f"eq.{student.id}")
    return SubscriptionInfo(
        plan=plan,
        current_period_end=row["current_period_end"] if row and plan != "free" else None,
        today=[
            UsageLine(kind=kind, used=used[kind], limit=limit) for kind, limit in limits.items()
        ],
        plans=[PlanLimits(plan=name, **values) for name, values in LIMITS.items()],
    )
