from datetime import datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Form, Query, Request

from app.api.uploads import Recording
from app.core.auth import CurrentStudent
from app.schemas.learning import (
    CallAnswer,
    CallOffer,
    ClientId,
    Conversation,
    ConversationDetail,
    Message,
    NewConversation,
    NewMessage,
    SpokenLines,
    Turn,
)
from app.services.conversations import Conversations

router = APIRouter(prefix="/conversations", tags=["Conversations"])


def get_conversations(request: Request) -> Conversations:
    return request.app.state.conversations


Service = Annotated[Conversations, Depends(get_conversations)]


@router.post("", status_code=201, summary="Start a conversation about any topic")
async def create(new: NewConversation, student: CurrentStudent, service: Service) -> Conversation:
    return await service.create(student, new)


@router.get("", summary="Past conversations, newest first, 20 at a time")
async def read_all(
    student: CurrentStudent,
    service: Service,
    before: Annotated[datetime | None, Query(description="started_at of the last one")] = None,
) -> list[Conversation]:
    return await service.history(student, before)


@router.get("/{id}", summary="One conversation with its messages, corrections and report")
async def read_one(id: UUID, student: CurrentStudent, service: Service) -> ConversationDetail:
    return await service.detail(student, str(id))


@router.delete("/{id}", status_code=204, summary="Delete a conversation")
async def delete(id: UUID, student: CurrentStudent, service: Service) -> None:
    await service.delete(student, str(id))


@router.post("/{id}/opening", summary="The tutor's first message (text and push-to-talk)")
async def opening(id: UUID, student: CurrentStudent, service: Service) -> Message:
    return await service.opening(student, str(id))


@router.post("/{id}/messages", summary="Send a text message and get the tutor's answer")
async def send_message(
    id: UUID, message: NewMessage, student: CurrentStudent, service: Service
) -> Turn:
    return await service.say(student, str(id), message.client_id, message.text)


@router.post("/{id}/speech", summary="Send a recording and get the tutor's answer")
async def send_speech(
    id: UUID,
    recording: Recording,
    client_id: Annotated[ClientId, Form()],
    seconds: Annotated[int, Form(ge=1, le=180)],
    student: CurrentStudent,
    service: Service,
) -> Turn:
    return await service.say_aloud(student, str(id), client_id, recording, seconds)


@router.post("/{id}/call", summary="Connect a live voice call")
async def start_call(
    id: UUID, offer: CallOffer, student: CurrentStudent, service: Service
) -> CallAnswer:
    return await service.start_call(student, str(id), offer.sdp)


@router.post("/{id}/call/end", status_code=204, summary="Leave a live call, for example to pause")
async def leave_call(id: UUID, student: CurrentStudent, service: Service) -> None:
    await service.leave_call(student, str(id))


@router.post("/{id}/lines", status_code=204, summary="Save what was said in a live call")
async def save_lines(
    id: UUID, spoken: SpokenLines, student: CurrentStudent, service: Service
) -> None:
    await service.save_lines(student, str(id), spoken.lines)


@router.post("/{id}/end", summary="End the conversation and write its report")
async def end(id: UUID, student: CurrentStudent, service: Service) -> ConversationDetail:
    return await service.end(student, str(id))


@router.post("/{id}/report", summary="Try again to write the report of an ended conversation")
async def write_report(id: UUID, student: CurrentStudent, service: Service) -> ConversationDetail:
    return await service.report(student, str(id))
