"""Checks recordings before they go anywhere. They are never stored."""

from typing import Annotated

from fastapi import Depends, File, UploadFile

from app.core.errors import AppError

# About three minutes of speech in the formats that browsers and phones record.
MOST_BYTES = 6 * 1024 * 1024

EXTENSIONS = {
    "audio/webm": "webm",
    "video/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mp4": "m4a",
    "audio/m4a": "m4a",
    "audio/x-m4a": "m4a",
    "audio/aac": "m4a",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
}


async def read_recording(
    audio: Annotated[UploadFile, File(description="webm, ogg, m4a, mp3 or wav, up to 6 MB")],
) -> tuple[bytes, str, str]:
    kind = (audio.content_type or "").split(";")[0].strip().lower()
    if kind not in EXTENSIONS:
        raise AppError(415, "wrong_audio_type", "This kind of recording is not supported.")
    content = await audio.read(MOST_BYTES + 1)
    if len(content) > MOST_BYTES:
        raise AppError(413, "recording_too_long", "This recording is too long.")
    if len(content) < 500:
        raise AppError(422, "nothing_heard", "The recording is empty. Please try once more.")
    return content, f"speech.{EXTENSIONS[kind]}", kind


Recording = Annotated[tuple[bytes, str, str], Depends(read_recording)]
