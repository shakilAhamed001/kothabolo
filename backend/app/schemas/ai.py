"""The exact shape of what the AI must answer. Gemini fills these in (structured outputs)."""

from pydantic import BaseModel, Field

from app.schemas.common import Category


class CorrectionDraft(BaseModel):
    original: str = Field(description="The student's own words, copied exactly")
    corrected: str = Field(description="The same sentence with only the mistake fixed")
    explanation: str = Field(description="One short, simple sentence that says why")
    rule: str = Field(description="The grammar rule in a few plain words")
    category: Category
    natural_version: str = Field(description="How a fluent speaker would say it")
    examples: list[str] = Field(description="Two new example sentences that use the same rule")


class WordDraft(BaseModel):
    word: str = Field(description="A useful English word or phrase, in its basic form")
    phonetic: str = Field(description="Pronunciation in IPA between slashes")
    meaning: str = Field(description="A simple English meaning")
    bangla: str = Field(description="The Bangla translation, in Bangla letters")
    example: str = Field(description="A sentence about the topic of this conversation")
    synonyms: list[str]
    antonyms: list[str]


class TutorTurn(BaseModel):
    reply: str = Field(description="What the tutor says next, ending with exactly one question")
    corrections: list[CorrectionDraft] = Field(description="Empty when nothing needs correcting")
    new_word: WordDraft | None = Field(description="At most one new word, only when it is useful")


class Opening(BaseModel):
    reply: str = Field(description="A short greeting and one interesting question about the topic")


class BetterExpression(BaseModel):
    said: str = Field(description="Something the student really said")
    better: str


class ReportDraft(BaseModel):
    summary: str = Field(description="Two sentences about what was discussed")
    strengths: list[str] = Field(description="Two or three, each with a real example")
    improvements: list[str] = Field(description="Two or three, specific and kind")
    fluency: str = Field(description="How easily ideas were expressed, judged from the words only")
    better_expressions: list[BetterExpression] = Field(description="At most four")
    corrections: list[CorrectionDraft] = Field(description="The most important mistakes, at most 6")
    new_words: list[WordDraft] = Field(description="Up to five useful words for this topic")
    next_topic: str = Field(description="A topic to practise next, at most 60 characters")
    next_reason: str = Field(description="One sentence that says why")


class GrammarCheck(BaseModel):
    is_correct: bool
    corrected: str = Field(description="The whole text, corrected")
    natural_version: str = Field(description="How a fluent speaker would say the whole text")
    corrections: list[CorrectionDraft]


class ChallengeFeedback(BaseModel):
    praise: str = Field(description="One specific thing the student did well")
    advice: str = Field(description="One specific thing to try next time")
    better_answer: str = Field(description="The student's own answer, improved but still theirs")
    corrections: list[CorrectionDraft] = Field(description="At most three")
