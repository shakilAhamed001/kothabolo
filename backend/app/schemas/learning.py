from datetime import date, datetime
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

from app.schemas.ai import BetterExpression
from app.schemas.common import (
    Category,
    Kind,
    Level,
    Minutes,
    Mode,
    Personality,
    Sentence,
    Topic,
)

ClientId = Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9_-]{8,80}$")]


class Correction(BaseModel):
    id: str
    message_id: str | None = None
    category: Category
    original: str
    corrected: str
    explanation: str
    rule: str
    natural_version: str
    examples: list[str]
    created_at: datetime


class Word(BaseModel):
    id: str
    word: str
    level: Level
    phonetic: str
    meaning: str
    bangla: str
    example: str
    synonyms: list[str]
    antonyms: list[str]
    saved: bool = False


class Message(BaseModel):
    id: str
    client_id: str
    position: int
    role: str
    content: str


class NewConversation(BaseModel):
    topic: Topic
    kind: Kind = "topic"
    level: Level
    minutes: Minutes
    mode: Mode
    personality: Personality


class Report(BaseModel):
    summary: str
    strengths: list[str]
    improvements: list[str]
    fluency: str
    better_expressions: list[BetterExpression]
    new_words: list[Word]
    next_topic: str
    next_reason: str


class Conversation(BaseModel):
    id: str
    topic: str
    kind: Kind
    level: Level
    personality: Personality
    mode: Mode
    minutes: Minutes
    status: str
    started_at: datetime
    ended_at: datetime | None
    voice_seconds: int
    has_report: bool


class ConversationDetail(Conversation):
    messages: list[Message]
    corrections: list[Correction]
    report: Report | None


class NewMessage(BaseModel):
    client_id: ClientId
    text: Sentence


class Turn(BaseModel):
    """What the student said, and the tutor's answer to it."""

    student: Message
    tutor: Message
    corrections: list[Correction]
    new_word: Word | None


class CallAnswer(BaseModel):
    model: str
    address: str = Field(description="Where the browser connects. It works once, for this call")
    seconds: int
    next_position: int


class SpokenLine(BaseModel):
    client_id: ClientId
    position: int = Field(ge=0, le=100_000)
    role: Annotated[str, StringConstraints(pattern="^(student|tutor)$")]
    content: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=8000)]


class SpokenLines(BaseModel):
    lines: list[SpokenLine] = Field(min_length=1, max_length=50)


class GrammarText(BaseModel):
    text: Sentence


class GrammarResult(BaseModel):
    is_correct: bool
    corrected: str
    natural_version: str
    corrections: list[Correction]


class Pattern(BaseModel):
    """A kind of mistake that keeps coming back."""

    category: Category
    count: int
    latest: Correction


class Review(BaseModel):
    correct: bool


class SavedWord(Word):
    box: int
    due_on: date


class QuizQuestion(BaseModel):
    word: Word
    options: list[str]
    answer: str


class HeardWord(BaseModel):
    word: str
    result: Annotated[str, Field(description="understood, different or missing")]
    heard: str | None


class PronunciationResult(BaseModel):
    id: str
    target: str
    heard: str
    words: list[HeardWord]
    understood_percent: int
    created_at: datetime


class Challenge(BaseModel):
    id: int
    title: str
    instructions: str
    level: Level
    seconds: int


class Feedback(BaseModel):
    praise: str
    advice: str
    better_answer: str
    corrections: list[Correction]


class Completion(BaseModel):
    day: date
    challenge: Challenge
    answer: str
    feedback: Feedback


class TodaysChallenge(BaseModel):
    challenge: Challenge
    completion: Completion | None


class Day(BaseModel):
    day: date
    voice_seconds: int
    conversations: int
    turns: int
    mistakes: int
    words_saved: int
    word_reviews: int
    pronunciation_attempts: int
    challenges: int


class Progress(BaseModel):
    today: date
    current_streak: int
    longest_streak: int
    total_voice_seconds: int
    total_conversations: int
    total_turns: int
    total_mistakes: int
    total_challenges: int
    total_pronunciation_attempts: int
    saved_words: int
    learned_words: int
    daily_goal_minutes: int
    # Every day of the last twelve weeks, oldest first, including days without practice.
    days: list[Day]
