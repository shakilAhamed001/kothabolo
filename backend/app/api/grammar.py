from collections import defaultdict

from fastapi import APIRouter

from app.api.deps import AiTutor, Server, UsageLimits
from app.core.auth import CurrentStudent
from app.schemas.ai import GrammarCheck
from app.schemas.learning import Correction, GrammarResult, GrammarText, Pattern
from app.services.ai import message
from app.services.learning import add_progress, preferences, save_corrections, student_day
from app.services.prompts import grammar_instructions

router = APIRouter(prefix="/grammar", tags=["Grammar"])


@router.post("/check", summary="Check a sentence or a short text")
async def check(
    text: GrammarText, student: CurrentStudent, server: Server, tutor: AiTutor, usage: UsageLimits
) -> GrammarResult:
    settings = await preferences(student)
    async with usage.spend(student.id, "checks"):
        answer = await tutor.ask(
            GrammarCheck,
            grammar_instructions(settings["level"], settings["explanation_language"]),
            [message("student", text.text)],
        )
    corrections = await save_corrections(server, student.id, answer.corrections[:10])
    await add_progress(
        server, student.id, student_day(settings), turns=1, mistakes=len(corrections)
    )
    return GrammarResult(
        is_correct=answer.is_correct and not corrections,
        corrected=answer.corrected,
        natural_version=answer.natural_version,
        corrections=corrections,
    )


@router.get("/corrections", summary="The latest 50 corrections")
async def read_corrections(student: CurrentStudent) -> list[Correction]:
    return await student.db.select("grammar_corrections", order="created_at.desc", limit=50)


@router.get("/patterns", summary="The kinds of mistake that keep coming back")
async def read_patterns(student: CurrentStudent) -> list[Pattern]:
    rows = await student.db.select("grammar_corrections", order="created_at.desc", limit=200)
    groups = defaultdict(list)
    for row in rows:
        groups[row["category"]].append(row)
    patterns = [
        Pattern(category=category, count=len(group), latest=group[0])
        for category, group in groups.items()
        if len(group) > 1
    ]
    return sorted(patterns, key=lambda pattern: -pattern.count)
