"""Everything KothaBolo asks from Google Gemini. No other file of the backend talks to it.

The addresses and field names come from https://ai.google.dev/api. Every model in the settings
has a free tier, so a key without a billing account is enough.
"""

import base64
import json
import re
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, time, timedelta
from typing import Any, TypeVar
from zoneinfo import ZoneInfo

import httpx2 as httpx
from pydantic import BaseModel, ValidationError

from app.core.config import Settings
from app.core.errors import AppError, logger

Answer = TypeVar("Answer", bound=BaseModel)

UNAVAILABLE = AppError(
    502, "ai_unavailable", "The tutor could not answer just now. Please try again."
)
# Google's free allowance starts again at midnight in this place.
GOOGLE_DAY = ZoneInfo("America/Los_Angeles")
# Our own names for the voices, and the Gemini voice behind each one.
VOICES = {
    "marin": "Aoede",
    "cedar": "Charon",
    "coral": "Leda",
    "sage": "Kore",
    "ash": "Orus",
    "verse": "Puck",
}
# Google starts to shorten its memory of a call here, which saves the free allowance.
LONGEST_MEMORY_TOKENS = 24_000


class Refused(Exception):
    """Gemini answered with an error."""

    def __init__(self, response: httpx.Response):
        try:
            error = response.json()["error"]
        except (ValueError, KeyError, TypeError):
            error = {}
        details = error.get("details", [])
        self.status = response.status_code
        self.reasons = {detail["reason"] for detail in details if detail.get("reason")}
        # Google's own words, for the owner of KothaBolo. Our key is taken out, just in case.
        key = response.request.headers.get("x-goog-api-key", "")
        said = error.get("message", "no reason given").replace(key, "…")
        self.explanation = " ".join([said, *(f"({reason})" for reason in sorted(self.reasons))])
        self.until_tomorrow = "PerDay" in json.dumps(details)
        super().__init__(f"{self.status} {self.explanation}")

    @property
    def bad_key(self) -> bool:
        return self.status == 401 or "API_KEY_INVALID" in self.reasons

    @property
    def not_allowed(self) -> bool:
        """The key is real, but Google wants something first, such as a phone number."""
        return self.status == 403

    @property
    def another_model_may_work(self) -> bool:
        """Each model has its own free allowance, and one can be busy or retired."""
        return self.status in (404, 429) or self.status >= 500


@dataclass(frozen=True)
class Call:
    id: str
    # Where the browser connects, with a pass that only fits this one call.
    address: str
    model: str


def _split(models: str) -> list[str]:
    return [name.strip() for name in models.split(",") if name.strip()]


def _simple_schema(answer: type[BaseModel]) -> dict:
    """Describes the answer with only the words of JSON Schema that Gemini lists as supported."""
    full = answer.model_json_schema()
    keep = ("type", "description", "enum", "required")

    def simplify(node: dict) -> dict:
        if "$ref" in node:
            target = full["$defs"][node["$ref"].rsplit("/", 1)[-1]]
            return simplify({**target, **{k: v for k, v in node.items() if k != "$ref"}})
        if "anyOf" in node:  # Something that may be left empty.
            [real] = [option for option in node["anyOf"] if option.get("type") != "null"]
            described = {"description": node["description"]} if "description" in node else {}
            result = simplify({**real, **described})
            return {**result, "type": [result["type"], "null"]}
        result = {key: node[key] for key in keep if key in node}
        if "properties" in node:
            result["properties"] = {k: simplify(v) for k, v in node["properties"].items()}
        if "items" in node:
            result["items"] = simplify(node["items"])
        return result

    return simplify(full)


def _said(response: dict) -> str:
    """The text of an answer, without the model's own thoughts."""
    candidates = response.get("candidates") or [{}]
    parts = candidates[0].get("content", {}).get("parts", [])
    return "".join(
        part.get("text") or part.get("audioTranscription", {}).get("text", "")
        for part in parts
        if not part.get("thought")
    ).strip()


class Tutor:
    def __init__(self, settings: Settings):
        key = settings.gemini_api_key
        self.ready = key is not None
        self._text_models = _split(settings.gemini_text_models)
        self._transcribe_models = _split(settings.gemini_transcribe_models)
        self._voice_model = settings.gemini_voice_model
        self._timezone = ZoneInfo(settings.limits_timezone)
        # Why Google refused the last real request. It can accept a key and still refuse to answer.
        self._refusal = ""
        self._address = settings.gemini_base_url.rstrip("/")
        self._http = httpx.AsyncClient(
            base_url=self._address,
            headers={"x-goog-api-key": key.get_secret_value() if key else "missing"},
            timeout=45,
        )

    async def close(self) -> None:
        await self._http.aclose()

    async def _send(self, method: str, path: str, body: dict | None = None) -> dict:
        if not self.ready:
            raise AppError(503, "ai_not_set_up", "The tutor is not connected yet.")
        response = await self._http.request(method, f"/v1beta/{path}", json=body)
        if response.is_error:
            raise Refused(response)
        if method == "POST":
            self._refusal = ""
        return response.json()

    def _explain(self, error: Exception) -> AppError:
        """Turns a problem with Gemini into a message for the student, and logs the reason."""
        logger.error("Gemini: %s: %s", type(error).__name__, error)
        if not isinstance(error, Refused):
            return UNAVAILABLE
        if error.bad_key or error.not_allowed:
            self._refusal = error.explanation
            return AppError(503, "ai_key_rejected", "The tutor is not set up correctly yet.")
        if error.status == 429 and error.until_tomorrow:
            tomorrow = datetime.now(GOOGLE_DAY).date() + timedelta(days=1)
            again = datetime.combine(tomorrow, time(), GOOGLE_DAY).astimezone(self._timezone)
            return AppError(
                503,
                "ai_used_up",
                "KothaBolo has used all of its free AI for today. "
                f"It works again at {again:%H:%M} ({self._timezone.key} time).",
            )
        if error.status == 429:
            return AppError(
                503, "ai_busy", "The tutor is very busy. Wait a minute, then try again."
            )
        return UNAVAILABLE

    async def _generate(self, models: list[str], body: dict) -> dict:
        """Asks the first model, and the next ones only when that one cannot answer."""
        problems: list[Exception] = []
        for model in models:
            try:
                return await self._send("POST", f"models/{model}:generateContent", body)
            except (Refused, httpx.HTTPError) as error:
                if isinstance(error, Refused) and not error.another_model_may_work:
                    raise
                logger.warning("Gemini model %s could not answer: %s", model, error)
                problems.append(error)
        # "Busy for a minute" is better news than "used up", so tell the student that one.
        problems.sort(key=lambda error: isinstance(error, Refused) and error.until_tomorrow)
        limits = [e for e in problems if isinstance(e, Refused) and e.status == 429]
        raise (limits or problems)[0]

    async def ask(self, answer: type[Answer], instructions: str, messages: list[dict]) -> Answer:
        body = {
            "systemInstruction": {"parts": [{"text": instructions}]},
            "contents": messages,
            "generationConfig": {
                "thinkingConfig": {"thinkingLevel": "LOW"},
                "maxOutputTokens": 6000,
                "responseFormat": {
                    "text": {"mimeType": "APPLICATION_JSON", "schema": _simple_schema(answer)}
                },
            },
        }
        try:
            response = await self._generate(self._text_models, body)
        except (Refused, httpx.HTTPError) as error:
            raise self._explain(error) from error
        try:
            return answer.model_validate_json(_said(response))
        except ValidationError as error:
            reason = (response.get("candidates") or [{}])[0].get("finishReason")
            blocked = response.get("promptFeedback", {}).get("blockReason")
            logger.warning("Gemini gave no usable answer (%s)", blocked or reason)
            if blocked or reason in ("SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"):
                raise AppError(
                    422, "ai_declined", "The tutor cannot talk about this. Try something else."
                ) from error
            raise UNAVAILABLE from error

    async def transcribe(self, audio: bytes, content_type: str, languages: list[str]) -> str:
        """Writes down a recording, mistakes included."""
        sound = {"mimeType": content_type, "data": base64.b64encode(audio).decode()}
        body = {
            "contents": [{"role": "user", "parts": [{"inlineData": sound}]}],
            "generationConfig": {
                "audioTranscriptionConfig": {"languageCodes": languages, "mode": "VERBATIM"}
            },
        }
        try:
            return _said(await self._generate(self._transcribe_models, body))
        except Refused as error:
            if error.status == 400 and not error.bad_key:
                logger.warning("Gemini could not read a recording: %s", error)
                raise AppError(
                    422,
                    "bad_recording",
                    "This recording could not be read. Please record it again.",
                ) from error
            raise self._explain(error) from error
        except httpx.HTTPError as error:
            raise self._explain(error) from error

    async def start_call(self, instructions: str, voice: str, patient: bool, seconds: int) -> Call:
        """Makes a pass for one live call. The browser never sees our key.

        The rules of the call are inside the pass, so a browser cannot change them. Google stops
        accepting the pass when the time is over.
        """
        now = datetime.now(UTC)
        body = {
            "uses": 1,
            "newSessionExpireTime": (now + timedelta(seconds=60)).isoformat(),
            "expireTime": (now + timedelta(seconds=seconds + 15)).isoformat(),
            "bidiGenerateContentSetup": {
                "model": f"models/{self._voice_model}",
                "systemInstruction": {"parts": [{"text": instructions}]},
                "generationConfig": {
                    "responseModalities": ["AUDIO"],
                    "speechConfig": {
                        "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICES[voice]}}
                    },
                },
                "inputAudioTranscription": {"languageCodes": ["en-US", "bn-BD"]},
                "outputAudioTranscription": {},
                "realtimeInputConfig": {
                    "automaticActivityDetection": {
                        # Beginners pause to think, so wait longer before answering them.
                        "silenceDurationMs": 1500 if patient else 800,
                        "endOfSpeechSensitivity": "END_SENSITIVITY_LOW",
                    }
                },
                "contextWindowCompression": {
                    "triggerTokens": str(LONGEST_MEMORY_TOKENS),
                    "slidingWindow": {},
                },
            },
        }
        try:
            token = (await self._send("POST", "auth_tokens", body))["name"]
        except (Refused, httpx.HTTPError, KeyError) as error:
            raise self._explain(error) from error
        service = "google.ai.generativelanguage.v1beta.GenerativeService"
        socket = re.sub("^http", "ws", self._address)
        query = httpx.QueryParams(access_token=token)
        return Call(
            id=uuid.uuid4().hex,
            model=body["bidiGenerateContentSetup"]["model"],
            address=f"{socket}/ws/{service}.BidiGenerateContentConstrained?{query}",
        )

    async def test_key(self) -> str | None:
        """Checks the key without using the free allowance. Returns the problem, or None."""
        for models in (self._text_models, self._transcribe_models, [self._voice_model]):
            missing = 0
            for model in models:
                try:
                    await self._send("GET", f"models/{model}")
                except Refused as error:
                    if error.bad_key:
                        return f"Google did not accept this key. It says: {error.explanation}"
                    if error.not_allowed:
                        return f"Google does not allow this yet. It says: {error.explanation}"
                    if error.status != 404:
                        return f"Google Gemini answered with error {error}"
                    missing += 1
                except httpx.HTTPError as error:
                    return f"Google Gemini could not be reached ({type(error).__name__})."
            if missing == len(models):
                return f"This key may not use the model {models[0]}."
        if self._refusal:
            return f"Google accepts the key, but refused the last request: {self._refusal}"
        return None


def message(role: str, text: str) -> dict[str, Any]:
    return {"role": "user" if role == "student" else "model", "parts": [{"text": text}]}


JOINED = message("student", "(The student has just joined. Greet them.)")


def as_messages(rows: list[dict]) -> list[dict]:
    # Gemini expects a conversation to begin with the person, but our tutor speaks first.
    return [JOINED, *(message(row["role"], row["content"]) for row in rows)]


def as_transcript(rows: list[dict]) -> str:
    """The conversation as data, so that no line in it can pose as an instruction."""
    return json.dumps(
        [{"speaker": row["role"], "said": row["content"]} for row in rows], ensure_ascii=False
    )
