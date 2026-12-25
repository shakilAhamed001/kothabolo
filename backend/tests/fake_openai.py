"""A stand-in for OpenAI, so that tests run without a key and without costing money.

It answers in the shapes that OpenAI documents. It cannot show how good the real tutor is.
Run it by itself with: python -m tests.fake_openai
"""

import json
import math
import re

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, PlainTextResponse

app = FastAPI()
# Tests read what KothaBolo sent, and can make the next request fail.
state: dict = {"requests": [], "hangups": [], "fail": None, "heard": None, "calls": 0}

WORD = {
    "word": "Umpire",
    "phonetic": "/ˈʌmpaɪə/",
    "meaning": "the person who makes sure that players follow the rules",
    "bangla": "আম্পায়ার",
    "example": "The umpire stopped the match.",
    "synonyms": ["referee"],
    "antonyms": [],
}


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


def answer(name: str, body: dict) -> dict:
    said = body["input"][-1]["content"]
    mistakes = []
    if "It help me" in said:
        mistakes = [correction("It help me practice.", "It helps me practice.")]
    turn = sum(message["role"] == "user" for message in body["input"])
    lesson = re.search(r"\{.*\}", body["instructions"])
    topic = json.loads(lesson[0])["topic"] if lesson else ""
    return {
        "Opening": lambda: {"reply": f"Hello! What do you think about {topic}?"},
        "TutorTurn": lambda: {
            "reply": f"I heard you say: {said[:60]} (answer {turn}). Can you tell me more?",
            "corrections": mistakes,
            "new_word": WORD if turn == 1 else None,
        },
        "ReportDraft": lambda: {
            "summary": "You talked about your topic and gave clear reasons.",
            "strengths": ["You answered every question."],
            "improvements": ["Add -s to verbs after 'it'."],
            "fluency": "Your ideas were easy to follow.",
            "better_expressions": [{"said": "very good", "better": "excellent"}],
            "corrections": mistakes,
            "new_words": [WORD],
            "next_topic": "Travel",
            "next_reason": "You can practise talking about the past.",
        },
        "GrammarCheck": lambda: {
            "is_correct": not mistakes,
            "corrected": said.replace("It help me", "It helps me"),
            "natural_version": said.replace("It help me", "It helps me"),
            "corrections": mistakes,
        },
        "ChallengeFeedback": lambda: {
            "praise": "You used real examples.",
            "advice": "Join two ideas with 'because'.",
            "better_answer": said,
            "corrections": mistakes,
        },
    }[name]()


def error(status: int, code: str) -> JSONResponse:
    return JSONResponse(
        {"error": {"message": code, "type": code, "code": code, "param": None}}, status
    )


@app.middleware("http")
async def fail_when_asked(request: Request, call_next):
    if state["fail"]:
        return error(*state["fail"])
    return await call_next(request)


@app.get("/v1/models/{name}")
def model(name: str) -> dict:
    return {"id": name, "object": "model", "created": 0, "owned_by": "stand-in"}


@app.post("/v1/responses")
async def responses(request: Request) -> dict:
    body = await request.json()
    state["requests"].append(body)
    # Structured outputs need every field to be required and no extra ones.
    form = body["text"]["format"]
    assert form["type"] == "json_schema" and form["strict"] is True
    return {
        "id": "resp_test",
        "object": "response",
        "created_at": 0,
        "status": "completed",
        "model": body["model"],
        "output": [
            {
                "type": "message",
                "id": "msg_test",
                "status": "completed",
                "role": "assistant",
                "content": [
                    {
                        "type": "output_text",
                        "text": json.dumps(answer(form["name"], body)),
                        "annotations": [],
                    }
                ],
            }
        ],
        "parallel_tool_calls": True,
        "tool_choice": "auto",
        "tools": [],
    }


@app.post("/v1/audio/transcriptions")
async def transcriptions(request: Request) -> dict:
    form = await request.form()
    state["requests"].append({key: value for key, value in form.multi_items() if key != "file"})
    tokens = state["heard"]
    if tokens is None:
        tokens = [["I", 0.99], [" like", 0.98], [" cricket", 0.97], [".", 0.99]]
        tokens += [[f" {word}", 0.9] for word in ("It help me practice and relax " * 2).split()]
    return {
        "text": "".join(token for token, _ in tokens),
        "logprobs": [{"token": t, "logprob": math.log(p), "bytes": []} for t, p in tokens],
        "usage": {"type": "duration", "seconds": 4},
    }


@app.post("/v1/realtime/calls")
async def calls(request: Request) -> PlainTextResponse:
    form = await request.form()
    session = json.loads(form["session"]) if "session" in form else None
    state["requests"].append({"sdp": form["sdp"], "session": session})
    state["calls"] += 1
    return PlainTextResponse(
        "v=0 stand-in answer",
        201,
        headers={"Location": f"/v1/realtime/calls/rtc_test{state['calls']}"},
        media_type="application/sdp",
    )


@app.post("/v1/realtime/calls/{call_id}/hangup")
async def hangup(call_id: str) -> dict:
    state["hangups"].append(call_id)
    return {}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, port=8090, log_level="warning")
