"""Tests for the rules that need no database and no AI."""

import json
from datetime import UTC, date, datetime, timedelta
from typing import get_args

import pytest

from app.api.progress import streaks
from app.core.config import BACKEND_DIR
from app.core.errors import AppError
from app.core.rate_limit import RateLimiter
from app.schemas import common
from app.services import prompts
from app.services.ai import _words_with_confidence
from app.services.plans import LIMITS, current_plan
from app.services.pronunciation import compare, understood_percent


def results(target, heard):
    words = compare(target, [(word, None) for word in heard.split()])
    return [word.result for word in words]


def test_pronunciation_ignores_case_punctuation_and_numbers():
    assert set(results("Don't buy two, please!", "don’t buy 2 please")) == {"understood"}
    assert set(results("A well-known man", "a well known man")) == {"understood"}


def test_pronunciation_finds_the_problem_word():
    assert results("I like big ships", "I like big sheep") == ["understood"] * 3 + ["different"]
    assert results("She is very happy", "she is happy")[2] == "missing"
    assert understood_percent(compare("Hello there", [])) == 0


def test_pieces_become_words_with_their_weakest_confidence():
    tokens = [("I", 0.9), (" comf", 0.8), ("ortable", 0.3), (".", 0.9)]
    assert _words_with_confidence("I comfortable.", tokens) == [("I", 0.9), ("comfortable.", 0.3)]
    assert _words_with_confidence("Other text", tokens) == [("Other", None), ("text", None)]


def test_streaks():
    today = date(2026, 12, 25)
    day = lambda ago: today - timedelta(days=ago)  # noqa: E731
    assert streaks(set(), today) == (0, 0)
    assert streaks({day(0), day(1), day(2)}, today) == (3, 3)
    assert streaks({day(1), day(2)}, today) == (2, 2)  # Today is not over yet.
    assert streaks({day(2), day(3), day(4), day(0)}, today) == (1, 3)
    assert streaks({day(2)}, today) == (0, 1)


def test_paid_plans_end():
    now = datetime(2026, 12, 25, tzinfo=UTC)
    plan = {"plan": "pro", "current_period_end": "2026-12-26T00:00:00+00:00"}
    assert current_plan(plan, now) == "pro"
    assert current_plan(plan, now + timedelta(days=2)) == "free"
    assert current_plan(None, now) == "free"
    assert LIMITS["free"]["messages"] < LIMITS["pro"]["messages"] < LIMITS["premium"]["messages"]


def test_rate_limit():
    time = [0.0]
    limiter = RateLimiter(limit=2, seconds=60, clock=lambda: time[0])
    limiter.check("a")
    limiter.check("a")
    limiter.check("b")
    with pytest.raises(AppError):
        limiter.check("a")
    time[0] = 61
    limiter.check("a")


def test_every_choice_has_instructions_and_is_in_the_apps():
    shared = json.loads((BACKEND_DIR.parent / "contracts" / "practice.json").read_text("utf-8"))
    ids = lambda name: {item["id"] for item in shared[name]}  # noqa: E731
    assert set(get_args(common.Level)) == set(prompts.LEVELS) == ids("levels")
    assert set(get_args(common.Personality)) == set(prompts.PERSONALITIES) == ids("personalities")
    assert set(get_args(common.Correction)) == set(prompts.CORRECTIONS) == ids("corrections")
    assert set(get_args(common.Accent)) == set(prompts.ACCENTS) == ids("accents")
    assert set(get_args(common.Kind)) == set(prompts.KINDS) == {"topic", *ids("kinds")}
    assert set(get_args(common.ExplanationLanguage)) == set(prompts.EXPLAIN) == ids("languages")
    assert set(get_args(common.Voice)) == ids("voices")
    assert set(get_args(common.Mode)) == ids("modes")
    assert set(get_args(common.Minutes)) == set(shared["minutes"])
    assert set(get_args(common.Category)) == set(shared["mistakes"])
    limits = {
        plan["id"]: {kind: plan[kind] for kind in LIMITS["free"]} for plan in shared["plans"]
    }
    assert limits == LIMITS
