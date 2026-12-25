"""Compares what the student wanted to say with what speech recognition understood.

This is not a pronunciation score. It answers one honest question: were the words understood?
"""

import re
from difflib import SequenceMatcher

from app.schemas.learning import HeardWord

# Below this, the recognition was mostly guessing.
SURE = 0.6

NUMBERS = dict(
    zip(
        ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"],
        map(str, range(11)),
        strict=True,
    )
)


def _plain(word: str) -> str:
    word = re.sub(r"[^\w']", "", word.lower().replace("’", "'")).strip("'")
    return NUMBERS.get(word, word)


def _split(text: str) -> list[str]:
    return [word for word in re.split(r"[\s\-—–]+", text) if _plain(word)]


def compare(target: str, heard: list[tuple[str, float | None]]) -> list[HeardWord]:
    wanted = _split(target)
    said = [(part, sure) for word, sure in heard for part in _split(word)]
    matcher = SequenceMatcher(
        a=[_plain(word) for word in wanted], b=[_plain(word) for word, _ in said], autojunk=False
    )
    result: list[HeardWord] = []
    for tag, a_start, a_end, b_start, b_end in matcher.get_opcodes():
        if tag == "equal":
            for word, (_, sure) in zip(wanted[a_start:a_end], said[b_start:b_end], strict=True):
                unclear = sure is not None and sure < SURE
                result.append(
                    HeardWord(word=word, result="unclear" if unclear else "understood", heard=None)
                )
        elif tag in ("replace", "delete"):
            instead = [word for word, _ in said[b_start:b_end]]
            for index, word in enumerate(wanted[a_start:a_end]):
                if len(instead) == a_end - a_start:
                    match = instead[index]
                elif a_end - a_start == 1 and len(instead) <= 3:
                    match = " ".join(instead) or None
                else:
                    match = None  # Too different to say which word became which.
                result.append(
                    HeardWord(word=word, result="different" if instead else "missing", heard=match)
                )
    return result


def understood_percent(words: list[HeardWord]) -> int:
    if not words:
        return 0
    points = {"understood": 1, "unclear": 0.5}
    return round(100 * sum(points.get(word.result, 0) for word in words) / len(words))
