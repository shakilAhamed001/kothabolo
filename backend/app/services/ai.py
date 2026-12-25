"""Everything KothaBolo asks from OpenAI. No other file talks to OpenAI."""

import hashlib
import json
import math
from dataclasses import dataclass
from typing import TypeVar

import openai
from openai import AsyncOpenAI
from pydantic import BaseModel

from app.core.config import Settings
from app.core.errors import AppError, logger

Answer = TypeVar("Answer", bound=BaseModel)

UNAVAILABLE = AppError(
    502, "ai_unavailable", "The tutor could not answer just now. Please try again."
)


def _translate(error: Exception) -> AppError:
    """Turns an OpenAI problem into a message for the student, and logs the reason for you."""
    logger.error("OpenAI: %s: %s", type(error).__name__, getattr(error, "message", ""))
    if isinstance(error, openai.AuthenticationError | openai.PermissionDeniedError):
        return AppError(503, "ai_key_rejected", "The tutor is not set up correctly yet.")
    if getattr(error, "code", None) == "insufficient_quota":
        return AppError(503, "ai_no_credit", "The tutor is not available right now.")
    if isinstance(error, openai.RateLimitError):
        return AppError(503, "ai_busy", "The tutor is very busy. Please try again in a moment.")
    return UNAVAILABLE


@dataclass(frozen=True)
class Heard:
    text: str
    # Each word with how sure the speech recognition was, from 0 to 1, or None if unknown.
    words: list[tuple[str, float | None]]


@dataclass(frozen=True)
class Call:
    id: str
    answer: str


def _words_with_confidence(text: str, tokens: list[tuple[str, float]]) -> list:
    """Joins pieces like "comf" + "ortable" into words. A word is as sure as its weakest piece."""
    if "".join(token for token, _ in tokens).strip() != text.strip():
        return [(word, None) for word in text.split()]
    words: list[tuple[str, float | None]] = []
    current, sure = "", 1.0
    for token, probability in tokens:
        if token[:1].isspace() and current:
            words.append((current, sure))
            current, sure = "", 1.0
        current += token.strip()
        sure = min(sure, probability)
    if current:
        words.append((current, sure))
    return words


class Tutor:
    def __init__(self, settings: Settings):
        key = settings.openai_api_key
        self.ready = key is not None
        self._settings = settings
        self._client = AsyncOpenAI(
            api_key=key.get_secret_value() if key else "missing",
            base_url=settings.openai_base_url,
            timeout=45,
            max_retries=1,
        )

    def _require_key(self) -> None:
        if not self.ready:
            raise AppError(503, "ai_not_set_up", "The tutor is not connected yet.")

    @staticmethod
    def _safety_id(user_id: str) -> str:
        """Lets OpenAI spot abuse by one account without telling it who the student is."""
        return hashlib.sha256(f"kothabolo:{user_id}".encode()).hexdigest()

    async def ask(
        self, answer: type[Answer], user_id: str, instructions: str, messages: list[dict]
    ) -> Answer:
        self._require_key()
        try:
            response = await self._client.responses.parse(
                model=self._settings.openai_text_model,
                instructions=instructions,
                input=messages,
                text_format=answer,
                reasoning={"effort": "low"},
                max_output_tokens=6000,
                safety_identifier=self._safety_id(user_id),
                # OpenAI should not keep the student's conversations.
                store=False,
            )
        except (openai.OpenAIError, ValueError) as error:
            raise _translate(error) from error
        if response.output_parsed is None:
            logger.warning("OpenAI gave no usable answer (status %s)", response.status)
            raise UNAVAILABLE
        return response.output_parsed

    async def transcribe(
        self, audio: bytes, filename: str, content_type: str, languages: list[str]
    ) -> Heard:
        self._require_key()
        try:
            result = await self._client.audio.transcriptions.create(
                file=(filename, audio, content_type),
                model=self._settings.openai_transcribe_model,
                languages=languages,
                response_format="json",
                include=["logprobs"],
            )
        except openai.BadRequestError as error:
            logger.warning("OpenAI could not read a recording: %s", error.message)
            raise AppError(
                422, "bad_recording", "This recording could not be read. Please record it again."
            ) from error
        except openai.OpenAIError as error:
            raise _translate(error) from error
        text = result.text.strip()
        tokens = [
            (part.token, math.exp(part.logprob))
            for part in result.logprobs or []
            if part.token is not None and part.logprob is not None
        ]
        return Heard(text=text, words=_words_with_confidence(text, tokens))

    async def start_call(
        self, user_id: str, offer: str, instructions: str, voice: str, speed: float, patient: bool
    ) -> Call:
        """Connects the student's browser to a live voice. The browser never sees our key."""
        self._require_key()
        session = {
            "type": "realtime",
            "model": self._settings.openai_voice_model,
            "instructions": instructions,
            "output_modalities": ["audio"],
            "audio": {
                "input": {
                    "noise_reduction": {"type": "near_field"},
                    "transcription": {
                        "model": self._settings.openai_transcribe_model,
                        "languages": ["en", "bn"],
                    },
                    # Beginners pause to think, so wait longer before answering them.
                    "turn_detection": {
                        "type": "semantic_vad",
                        "eagerness": "low" if patient else "auto",
                        "create_response": True,
                        "interrupt_response": True,
                    },
                },
                "output": {"voice": voice, "speed": speed},
            },
        }
        try:
            response = await self._client.realtime.calls.create(
                sdp=offer,
                session=session,
                extra_headers={"OpenAI-Safety-Identifier": self._safety_id(user_id)},
            )
        except openai.OpenAIError as error:
            raise _translate(error) from error
        call_id = response.response.headers.get("location", "").rstrip("/").rsplit("/", 1)[-1]
        if not call_id:
            logger.error("OpenAI returned a call without an id, so it could not be ended on time.")
            raise UNAVAILABLE
        return Call(id=call_id, answer=response.text)

    async def end_call(self, call_id: str) -> None:
        try:
            await self._client.realtime.calls.hangup(call_id)
        except openai.NotFoundError:
            pass  # It has already ended.
        except openai.OpenAIError as error:
            logger.warning("Could not end call: %s", type(error).__name__)

    async def test_key(self) -> str | None:
        """Checks the key without spending money. Returns the problem, or None."""
        try:
            for model in (
                self._settings.openai_text_model,
                self._settings.openai_voice_model,
                self._settings.openai_transcribe_model,
            ):
                await self._client.models.retrieve(model)
        except openai.AuthenticationError:
            return "OpenAI did not accept this key."
        except (openai.NotFoundError, openai.PermissionDeniedError):
            return f"This key may not use the model {model}."
        except openai.OpenAIError as error:
            return f"OpenAI could not be reached ({type(error).__name__})."
        return None


def as_messages(rows: list[dict]) -> list[dict]:
    return [
        {"role": "user" if row["role"] == "student" else "assistant", "content": row["content"]}
        for row in rows
    ]


def as_transcript(rows: list[dict]) -> str:
    """The conversation as data, so that no line in it can pose as an instruction."""
    return json.dumps(
        [{"speaker": row["role"], "said": row["content"]} for row in rows], ensure_ascii=False
    )
