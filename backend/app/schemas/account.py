from typing import Annotated
from zoneinfo import available_timezones

from pydantic import BaseModel, Field, StringConstraints, field_validator

from app.schemas.common import (
    Accent,
    Correction,
    ExplanationLanguage,
    Level,
    Minutes,
    Mode,
    Personality,
    Theme,
    Topic,
    Voice,
)

DisplayName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class Preferences(BaseModel):
    level: Level
    personality: Personality
    correction: Correction
    explanation_language: ExplanationLanguage
    voice: Voice
    accent: Accent
    speed: float
    mode: Mode
    minutes: Minutes
    daily_goal_minutes: int
    favourite_topics: list[str]
    theme: Theme
    timezone: str


class PreferencesChange(BaseModel):
    """Send only what should change."""

    level: Level = None
    personality: Personality = None
    correction: Correction = None
    explanation_language: ExplanationLanguage = None
    voice: Voice = None
    accent: Accent = None
    speed: float = Field(None, ge=0.7, le=1.3)
    mode: Mode = None
    minutes: Minutes = None
    daily_goal_minutes: int = Field(None, ge=1, le=120)
    favourite_topics: list[Topic] = Field(None, max_length=10)
    theme: Theme = None
    timezone: str = None

    @field_validator("timezone")
    @classmethod
    def timezone_exists(cls, value: str) -> str:
        if value not in available_timezones():
            raise ValueError("Unknown time zone")
        return value


class ProfileChange(BaseModel):
    display_name: DisplayName


class Me(BaseModel):
    id: str
    display_name: str
    preferences: Preferences
    plan: str


class PublicConfig(BaseModel):
    """What the website and app need to log students in. Nothing here is secret."""

    supabase_url: str
    supabase_publishable_key: str


class UsageLine(BaseModel):
    kind: str
    used: int
    limit: int


class PlanLimits(BaseModel):
    plan: str
    messages: int
    voice_seconds: int
    checks: int


class SubscriptionInfo(BaseModel):
    plan: str
    current_period_end: str | None
    today: list[UsageLine]
    plans: list[PlanLimits]
