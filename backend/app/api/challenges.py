from typing import Annotated

from fastapi import APIRouter, Body

from app.api.deps import AiTutor, Server, UsageLimits
from app.api.uploads import Recording
from app.core.auth import CurrentStudent, Student
from app.core.errors import AppError, not_found
from app.schemas.ai import ChallengeFeedback
from app.schemas.common import Sentence
from app.schemas.learning import Challenge, Completion, Feedback, TodaysChallenge
from app.services.ai import Tutor
from app.services.database import Connection, Row
from app.services.learning import add_progress, preferences, save_corrections, student_day
from app.services.prompts import challenge_instructions

router = APIRouter(prefix="/challenges", tags=["Challenges"])

# Shorter answers do not give the tutor enough to talk about.
FEWEST_WORDS = 12


async def _todays_challenge(student: Student, settings: Row) -> tuple[Challenge, Row | None]:
    day = student_day(settings)
    done = await student.db.one("challenge_completions", day=f"eq.{day}")
    if done:  # Changing level later in the day must not change today's finished challenge.
        row = await student.db.one("daily_challenges", id=f"eq.{done['challenge_id']}")
        return Challenge(**row), done
    rows = await student.db.select("daily_challenges", level=f"eq.{settings['level']}", order="id")
    if not rows:
        raise not_found("challenge")
    return Challenge(**rows[day.toordinal() % len(rows)]), None


def _completion(challenge: Challenge, row: Row) -> Completion:
    return Completion(
        day=row["day"], challenge=challenge, answer=row["answer"], feedback=row["feedback"]
    )


@router.get("/today", summary="Today's challenge, and the feedback if it is done")
async def read_today(student: CurrentStudent) -> TodaysChallenge:
    challenge, done = await _todays_challenge(student, await preferences(student))
    return TodaysChallenge(
        challenge=challenge, completion=_completion(challenge, done) if done else None
    )


async def _complete(
    student: Student, server: Connection, tutor: Tutor, answer: str, settings: Row
) -> Completion:
    challenge, done = await _todays_challenge(student, settings)
    if done:
        return _completion(challenge, done)
    if len(answer.split()) < FEWEST_WORDS:
        raise AppError(422, "say_more", f"Say a little more. Use at least {FEWEST_WORDS} words.")
    draft = await tutor.ask(
        ChallengeFeedback,
        student.id,
        challenge_instructions(
            settings["level"], settings["explanation_language"], challenge.instructions
        ),
        [{"role": "user", "content": answer}],
    )
    corrections = await save_corrections(server, student.id, draft.corrections[:3])
    feedback = Feedback(**draft.model_dump(exclude={"corrections"}), corrections=corrections)
    day = student_day(settings)
    rows = await server.insert(
        "challenge_completions",
        {
            "user_id": student.id,
            "challenge_id": challenge.id,
            "day": str(day),
            "answer": answer,
            "feedback": feedback.model_dump(mode="json"),
        },
        on_conflict="user_id,day",
    )
    if rows:
        await add_progress(
            server, student.id, day, challenges=1, turns=1, mistakes=len(corrections)
        )
    return Completion(day=day, challenge=challenge, answer=answer, feedback=feedback)


@router.post("/today/text", summary="Answer today's challenge in writing")
async def answer_in_writing(
    text: Annotated[Sentence, Body(embed=True)],
    student: CurrentStudent,
    server: Server,
    tutor: AiTutor,
    usage: UsageLimits,
) -> Completion:
    async with usage.spend(student.id, "checks"):
        return await _complete(student, server, tutor, text, await preferences(student))


@router.post("/today/speech", summary="Answer today's challenge aloud")
async def answer_aloud(
    recording: Recording,
    student: CurrentStudent,
    server: Server,
    tutor: AiTutor,
    usage: UsageLimits,
) -> Completion:
    async with usage.spend(student.id, "checks"):
        heard = await tutor.transcribe(*recording, languages=["en", "bn"])
        return await _complete(
            student, server, tutor, heard.text[:4000], await preferences(student)
        )


@router.get("/history", summary="The latest 30 finished challenges")
async def read_history(student: CurrentStudent) -> list[Completion]:
    rows = await student.db.select(
        "challenge_completions", select="*,daily_challenges(*)", order="day.desc", limit=30
    )
    return [_completion(Challenge(**row["daily_challenges"]), row) for row in rows]
