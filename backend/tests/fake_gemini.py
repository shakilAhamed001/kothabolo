"""A stand-in for Google Gemini, so that tests run without a key and without using anything up.

It answers in the shapes that Google documents. It cannot show how good the real tutor is.
Run it by itself with: python -m tests.fake_gemini
"""

import asyncio
import base64
import json
import math
import re
import struct

from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse

app = FastAPI()
# Tests read what KothaBolo sent, and can make the next requests fail.
# "fail" is (status, details), "fail_models" does the same for some models only.
state: dict = {
    "requests": [],
    "fail": None,
    "fail_models": {},
    "heard": None,
    "passes": {},
    "live": set(),
}

WORD = {
    "word": "Umpire",
    "phonetic": "/ˈʌmpaɪə/",
    "meaning": "the person who makes sure that players follow the rules",
    "bangla": "আম্পায়ার",
    "example": "The umpire stopped the match.",
    "synonyms": ["referee"],
    "antonyms": [],
}
USED_UP_TODAY = {
    "@type": "type.googleapis.com/google.rpc.QuotaFailure",
    "violations": [{"quotaId": "GenerateRequestsPerDayPerProjectPerModel-FreeTier"}],
}
BUSY = {
    "@type": "type.googleapis.com/google.rpc.QuotaFailure",
    "violations": [{"quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier"}],
}
BAD_KEY = {"@type": "type.googleapis.com/google.rpc.ErrorInfo", "reason": "API_KEY_INVALID"}


def correction(original: str, corrected: str) -> dict:
    return {
        "original": original,
        "corrected": corrected,
        "explanation": "Use 'helps' with 'it'.",
        "rule": "Add -s to the verb after he, she or it.",
        "category": "agreement",
        "natural_version": "It helps me practise whenever I like.",
        "examples": ["It works well.", "She likes tea."],
    }


def text_of(content: dict) -> str:
    return "".join(part["text"] for part in content["parts"])


def answer(fields: set[str], body: dict) -> dict:
    said = text_of(body["contents"][-1])
    mistakes = []
    if "It help me" in said:
        mistakes = [correction("It help me practice.", "It helps me practice.")]
    # The first message only says that the student has joined.
    turn = sum(content["role"] == "user" for content in body["contents"]) - 1
    lesson = re.search(r"\{.*\}", text_of(body["systemInstruction"]))
    if "praise" in fields:
        return {
            "praise": "You used real examples.",
            "advice": "Join two ideas with 'because'.",
            "better_answer": said,
            "corrections": mistakes,
        }
    if "is_correct" in fields:
        return {
            "is_correct": not mistakes,
            "corrected": said.replace("It help me", "It helps me"),
            "natural_version": said.replace("It help me", "It helps me"),
            "corrections": mistakes,
        }
    if "summary" in fields:
        return {
            "summary": "You talked about your topic and gave clear reasons.",
            "strengths": ["You answered every question."],
            "improvements": ["Add -s to verbs after 'it'."],
            "fluency": "Your ideas were easy to follow.",
            "better_expressions": [{"said": "very good", "better": "excellent"}],
            "corrections": mistakes,
            "new_words": [WORD],
            "next_topic": "Travel",
            "next_reason": "You can practise talking about the past.",
        }
    if "new_word" in fields:
        return {
            "reply": f"I heard you say: {said[:60]} (answer {turn}). Can you tell me more?",
            "corrections": mistakes,
            "new_word": WORD if turn == 1 else None,
        }
    return {"reply": f"Hello! What do you think about {json.loads(lesson[0])['topic']}?"}


def error(status: int, detail: dict | None = None) -> JSONResponse:
    body = {"code": status, "message": "stand-in", "status": "FAILED", "details": []}
    return JSONResponse({"error": {**body, "details": [detail] if detail else []}}, status)


@app.middleware("http")
async def fail_when_asked(request: Request, call_next):
    if state["fail"]:
        return error(*state["fail"])
    for name, failure in state["fail_models"].items():
        if f"/models/{name}" in request.url.path:
            return error(*failure)
    return await call_next(request)


@app.get("/v1beta/models/{name}")
def model(name: str) -> dict:
    return {"name": f"models/{name}"}


def check_schema(schema: dict) -> None:
    """Google ignores or refuses other words, so KothaBolo must not send them."""
    allowed = {"type", "description", "enum", "required", "properties", "items"}
    assert set(schema) <= allowed, schema
    for child in schema.get("properties", {}).values():
        check_schema(child)
    if "items" in schema:
        check_schema(schema["items"])


@app.post("/v1beta/models/{name}:generateContent")
async def generate(name: str, request: Request) -> dict:
    body = await request.json()
    state["requests"].append({"model": name, **body})
    if "audioTranscriptionConfig" in body["generationConfig"]:
        text = state["heard"]
        if text is None:
            text = "I like cricket. It help me practice and relax after a long day at work."
        parts = [{"text": text}] if text else []
    else:
        form = body["generationConfig"]["responseFormat"]["text"]
        assert form["mimeType"] == "APPLICATION_JSON"
        check_schema(form["schema"])
        fields = set(form["schema"]["properties"])
        parts = [
            {"text": "Thinking about the answer.", "thought": True},
            {"text": json.dumps(answer(fields, body))},
        ]
    content = {"role": "model", "parts": parts}
    return {"candidates": [{"content": content, "finishReason": "STOP", "index": 0}]}


@app.post("/v1beta/auth_tokens")
async def make_pass(request: Request) -> dict:
    body = await request.json()
    state["requests"].append(body)
    name = f"auth_tokens/test{len(state['passes']) + 1}"
    state["passes"][name] = {"uses": body["uses"], "setup": body["bidiGenerateContentSetup"]}
    return {"name": name}


# Live voice ----------------------------------------------------------------------------------

RATE = 24_000


def beep(seconds: float) -> str:
    samples = (
        int(9000 * math.sin(2 * math.pi * 330 * i / RATE)) for i in range(int(RATE * seconds))
    )
    return base64.b64encode(b"".join(struct.pack("<h", sample) for sample in samples)).decode()


SERVICE = "google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained"


@app.websocket(f"/ws/{SERVICE}")
async def live(socket: WebSocket, access_token: str) -> None:
    """Speaks first, then answers after every second of loud sound that is followed by quiet."""
    await socket.accept()
    known = state["passes"].get(access_token)
    if not known or known["uses"] < 1:
        return await socket.close(1008, "The token is not valid.")
    known["uses"] -= 1
    # Google sends its messages as binary frames that contain JSON.
    send = lambda message: socket.send_bytes(json.dumps(message).encode())  # noqa: E731
    say = lambda **content: send({"serverContent": content})  # noqa: E731

    async def speak(words: str) -> None:
        for piece in re.findall(r"\S+\s*", words):
            await say(outputTranscription={"text": piece})
            sound = {"mimeType": f"audio/pcm;rate={RATE}", "data": beep(0.25)}
            await say(modelTurn={"parts": [{"inlineData": sound}]})
            await asyncio.sleep(0.02)
        await say(generationComplete=True)
        await say(turnComplete=True)

    try:
        state["live"].add(socket)
        assert "setup" in await socket.receive_json()
        await send({"setupComplete": {}})
        loud = quiet = 0.0
        while True:
            message = (await socket.receive_json())["realtimeInput"]
            if "text" in message:
                await speak("Hello! What do you like about cricket?")
            if "audio" not in message:
                continue
            assert message["audio"]["mimeType"] == "audio/pcm;rate=16000"
            sound = base64.b64decode(message["audio"]["data"])
            samples = struct.unpack(f"<{len(sound) // 2}h", sound)
            seconds = len(samples) / 16_000
            if max(map(abs, samples), default=0) > 1000:
                if loud == 0:
                    await say(interrupted=True)
                loud, quiet = loud + seconds, 0.0
            else:
                quiet += seconds
            if loud > 0.3 and quiet > 0.5:
                loud = 0.0
                await say(inputTranscription={"text": "It help me "})
                await say(inputTranscription={"text": "relax after work."})
                await speak("Nice! It helps you relax. Which player do you admire?")
    except WebSocketDisconnect:
        pass
    finally:
        state["live"].discard(socket)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, port=8090, log_level="warning")
