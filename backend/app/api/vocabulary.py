import random
from datetime import timedelta
from uuid import UUID

from fastapi import APIRouter

from app.api.deps import Server
from app.core.auth import CurrentStudent, Student
from app.core.errors import AppError, not_found
from app.schemas.learning import QuizQuestion, Review, SavedWord, Word
from app.services.learning import add_progress, preferences, saved_word_ids, student_day

router = APIRouter(prefix="/vocabulary", tags=["Vocabulary"])

WORDS_A_DAY = 5
QUIZ_LENGTH = 10
MOST_SAVED = 1000
# How many days a word rests in each box before it comes back.
REST_DAYS = {1: 1, 2: 2, 3: 4, 4: 7, 5: 14}


@router.get("/daily", summary="Five words for today, at the student's level")
async def read_daily(student: CurrentStudent) -> list[Word]:
    settings = await preferences(student)
    words = await student.db.select(
        "vocabulary_words", user_id="is.null", level=f"eq.{settings['level']}", order="word"
    )
    if not words:
        return []
    start = student_day(settings).toordinal() * WORDS_A_DAY
    saved = await saved_word_ids(student)
    today = [words[(start + step) % len(words)] for step in range(min(WORDS_A_DAY, len(words)))]
    return [Word(**word, saved=word["id"] in saved) for word in today]


async def _saved(student: Student) -> list[SavedWord]:
    rows = await student.db.select(
        "saved_vocabulary",
        select="box,due_on,vocabulary_words(*)",
        order="due_on,created_at.desc",
        limit=MOST_SAVED,
    )
    return [
        SavedWord(**row["vocabulary_words"], saved=True, box=row["box"], due_on=row["due_on"])
        for row in rows
    ]


@router.get("/saved", summary="The student's own words")
async def read_saved(student: CurrentStudent) -> list[SavedWord]:
    return await _saved(student)


@router.put("/saved/{word_id}", status_code=204, summary="Save a word")
async def save(word_id: UUID, student: CurrentStudent, server: Server) -> None:
    # Read as the student, so another student's private word cannot be saved.
    if not await student.db.one("vocabulary_words", id=f"eq.{word_id}"):
        raise not_found("word")
    if len(await saved_word_ids(student)) >= MOST_SAVED:
        raise AppError(409, "list_full", "Your word list is full. Remove some words first.")
    day = student_day(await preferences(student))
    rows = await server.insert(
        "saved_vocabulary",
        {"user_id": student.id, "word_id": str(word_id), "due_on": str(day)},
        on_conflict="user_id,word_id",
    )
    await add_progress(server, student.id, day, words_saved=len(rows))


@router.delete("/saved/{word_id}", status_code=204, summary="Remove a saved word")
async def remove(word_id: UUID, student: CurrentStudent, server: Server) -> None:
    await server.delete("saved_vocabulary", user_id=f"eq.{student.id}", word_id=f"eq.{word_id}")


@router.post(
    "/saved/{word_id}/review", status_code=204, summary="Record a flashcard or quiz answer"
)
async def review(word_id: UUID, answer: Review, student: CurrentStudent, server: Server) -> None:
    row = await student.db.one("saved_vocabulary", word_id=f"eq.{word_id}")
    if not row:
        raise not_found("saved word")
    day = student_day(await preferences(student))
    # Repeating a word on the same day is good practice, but it moves up only when it is due.
    due = row["due_on"] <= str(day)
    box = row["box"] if not due else min(row["box"] + 1, 5)
    if not answer.correct:
        box = 1
    values = {
        "reviews": row["reviews"] + 1,
        "correct": row["correct"] + int(answer.correct),
        "box": box,
    }
    if due or not answer.correct:
        values["due_on"] = str(day + timedelta(days=REST_DAYS[box]))
    await server.update(
        "saved_vocabulary", values, user_id=f"eq.{student.id}", word_id=f"eq.{word_id}"
    )
    await add_progress(server, student.id, day, word_reviews=1)


@router.get("/quiz", summary="Up to ten questions about saved words")
async def read_quiz(student: CurrentStudent) -> list[QuizQuestion]:
    saved = await _saved(student)
    others = await student.db.select("vocabulary_words", select="meaning", limit=200)
    meanings = {row["meaning"] for row in others}
    questions = []
    # Words that are due come first, because the list is ordered by date.
    for word in saved[:QUIZ_LENGTH]:
        wrong = random.sample(sorted(meanings - {word.meaning}), 3)
        options = [word.meaning, *wrong]
        random.shuffle(options)
        questions.append(QuizQuestion(word=word, options=options, answer=word.meaning))
    return questions
