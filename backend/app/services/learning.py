"""Small jobs that several features share: settings, progress, corrections and new words."""

from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

from app.core.auth import Student
from app.core.errors import AppError
from app.schemas.ai import CorrectionDraft, WordDraft
from app.schemas.learning import Correction, Word
from app.services.database import Connection, Row

MOST_CORRECTIONS = {"gentle": 1, "normal": 2, "detailed": 4}


async def preferences(student: Student) -> Row:
    row = await student.db.one("user_preferences", user_id=f"eq.{student.id}")
    if not row:
        raise AppError(409, "account_incomplete", "Your account is not complete. Contact support.")
    return row


def student_day(preferences: Row, moment: datetime | None = None) -> date:
    return (moment or datetime.now(UTC)).astimezone(ZoneInfo(preferences["timezone"])).date()


async def add_progress(server: Connection, user_id: str, day: date, **counts: int) -> None:
    if any(counts.values()):
        arguments = {f"p_{name}": value for name, value in counts.items()}
        await server.call("add_progress", p_user=user_id, p_day=str(day), **arguments)


async def save_corrections(
    server: Connection,
    user_id: str,
    drafts: list[CorrectionDraft],
    *,
    session_id: str | None = None,
    message_id: str | None = None,
) -> list[Correction]:
    # The AI sometimes "corrects" a sentence into exactly the same sentence.
    real = [d for d in drafts if d.original.strip() and d.original.strip() != d.corrected.strip()]
    if not real:
        return []
    rows = await server.insert(
        "grammar_corrections",
        [
            {
                **draft.model_dump(),
                "user_id": user_id,
                "session_id": session_id,
                "message_id": message_id,
            }
            for draft in real
        ],
    )
    return [Correction(**row) for row in rows]


async def saved_word_ids(student: Student) -> set[str]:
    rows = await student.db.select("saved_vocabulary", select="word_id")
    return {row["word_id"] for row in rows}


async def store_words(
    server: Connection, student: Student, level: str, drafts: list[WordDraft]
) -> list[Word]:
    """Adds words from practice to the student's own list. They still choose which to save."""
    wanted = {d.word.strip().lower()[:80]: d for d in drafts if d.word.strip()}
    if not wanted:
        return []
    names = ",".join('"' + name.replace("\\", "").replace('"', "") + '"' for name in wanted)
    known = await student.db.select("vocabulary_words", word=f"in.({names})")
    found = {row["word"]: row for row in known}
    new = [
        {**draft.model_dump(), "word": name, "user_id": student.id, "level": level}
        for name, draft in wanted.items()
        if name not in found
    ]
    if new:
        rows = await server.insert("vocabulary_words", new, on_conflict="user_id,word", merge=True)
        found.update({row["word"]: row for row in rows})
    saved = await saved_word_ids(student)
    return [Word(**row, saved=row["id"] in saved) for row in found.values()]
