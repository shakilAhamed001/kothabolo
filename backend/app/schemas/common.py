"""Words with a fixed set of values. contracts/practice.json lists the same ones for the apps."""

from typing import Annotated, Literal

from pydantic import StringConstraints

Level = Literal["beginner", "intermediate", "advanced"]
Personality = Literal["friendly", "coach", "casual", "interviewer", "debater"]
Correction = Literal["gentle", "normal", "detailed"]
ExplanationLanguage = Literal["english", "bangla"]
Voice = Literal["marin", "cedar", "coral", "sage", "ash", "verse"]
Accent = Literal["american", "british", "indian"]
Mode = Literal["voice", "text"]
Kind = Literal["topic", "daily", "interview", "business"]
Minutes = Literal[5, 10, 15, 20]
Theme = Literal["light", "dark"]
Category = Literal[
    "tense",
    "agreement",
    "article",
    "preposition",
    "plural",
    "word_order",
    "word_choice",
    "spelling",
    "other",
]

Topic = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Sentence = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]
