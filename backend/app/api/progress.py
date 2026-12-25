from datetime import date, timedelta

from fastapi import APIRouter

from app.core.auth import CurrentStudent
from app.schemas.learning import Day, Progress
from app.services.learning import preferences, student_day

router = APIRouter(tags=["Progress"])

DAYS_SHOWN = 84
LAST_BOX = 5


def streaks(active: set[date], today: date) -> tuple[int, int]:
    """Counts days in a row. Today does not break a streak until it is over."""
    longest = run = 0
    previous = None
    for day in sorted(active):
        run = run + 1 if previous and day - previous == timedelta(days=1) else 1
        longest = max(longest, run)
        previous = day
    day = today if today in active else today - timedelta(days=1)
    current = 0
    while day in active:
        current += 1
        day -= timedelta(days=1)
    return current, longest


@router.get("/progress", summary="Totals, streak and the last twelve weeks")
async def read_progress(student: CurrentStudent) -> Progress:
    settings = await preferences(student)
    rows = await student.db.select("learning_progress", order="day.desc", limit=1000)
    saved = await student.db.select("saved_vocabulary", select="box", limit=1000)
    days = {date.fromisoformat(row["day"]): Day(**row) for row in rows}
    today = student_day(settings)
    current, longest = streaks(set(days), today)
    empty = {name: 0 for name in Day.model_fields if name != "day"}
    first = today - timedelta(days=DAYS_SHOWN - 1)
    shown = [first + timedelta(days=step) for step in range(DAYS_SHOWN)]

    def total(name: str) -> int:
        return sum(getattr(day, name) for day in days.values())

    return Progress(
        today=today,
        current_streak=current,
        longest_streak=longest,
        total_voice_seconds=total("voice_seconds"),
        total_conversations=total("conversations"),
        total_turns=total("turns"),
        total_mistakes=total("mistakes"),
        total_challenges=total("challenges"),
        total_pronunciation_attempts=total("pronunciation_attempts"),
        saved_words=len(saved),
        learned_words=sum(row["box"] == LAST_BOX for row in saved),
        daily_goal_minutes=settings["daily_goal_minutes"],
        days=[days.get(day) or Day(day=day, **empty) for day in shown],
    )
