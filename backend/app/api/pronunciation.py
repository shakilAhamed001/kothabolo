from typing import Annotated

from fastapi import APIRouter, Form
from pydantic import StringConstraints

from app.api.deps import AiTutor, Server, UsageLimits
from app.api.uploads import Recording
from app.core.auth import CurrentStudent
from app.core.errors import AppError
from app.schemas.learning import PronunciationResult
from app.services.learning import add_progress, preferences, student_day
from app.services.pronunciation import compare, understood_percent

router = APIRouter(prefix="/pronunciation", tags=["Pronunciation"])

Target = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=200, pattern=r"[A-Za-z]"),
]


@router.post("", summary="Find out which words were understood")
async def attempt(
    target: Annotated[Target, Form()],
    recording: Recording,
    student: CurrentStudent,
    server: Server,
    tutor: AiTutor,
    usage: UsageLimits,
) -> PronunciationResult:
    async with usage.spend(student.id, "checks"):
        # The target is not given to OpenAI, because a hint would make every attempt look good.
        heard = await tutor.transcribe(*recording, languages=["en"])
        if not heard.text:
            raise AppError(
                422, "nothing_heard", "I could not hear any words. Please try once more."
            )
    words = compare(target, heard.words)
    rows = await server.insert(
        "pronunciation_attempts",
        {
            "user_id": student.id,
            "target": target,
            "heard": heard.text[:2000],
            "words": [word.model_dump() for word in words],
            "understood_percent": understood_percent(words),
        },
    )
    day = student_day(await preferences(student))
    await add_progress(server, student.id, day, pronunciation_attempts=1)
    return rows[0]


@router.get("", summary="The latest 50 attempts")
async def read_attempts(student: CurrentStudent) -> list[PronunciationResult]:
    return await student.db.select("pronunciation_attempts", order="created_at.desc", limit=50)
