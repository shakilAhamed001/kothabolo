"""Conversations with the tutor: by text, by push-to-talk, and by live voice."""

import asyncio
import math
from collections import Counter
from datetime import UTC, datetime, timedelta

from app.core.auth import Student
from app.core.errors import AppError, logger, not_found
from app.schemas.ai import Opening, ReportDraft, TutorTurn
from app.schemas.learning import (
    CallAnswer,
    Conversation,
    ConversationDetail,
    Correction,
    Message,
    NewConversation,
    Report,
    SpokenLine,
    Turn,
)
from app.services import prompts
from app.services.ai import Tutor, as_messages, as_transcript
from app.services.database import DatabaseError, Row, Supabase
from app.services.learning import (
    MOST_CORRECTIONS,
    add_progress,
    preferences,
    save_corrections,
    store_words,
    student_day,
)
from app.services.plans import Usage

# The tutor reads this many recent messages, which keeps long conversations fast.
MEMORY = 40
MOST_MESSAGES = 1000
SHORTEST_CALL_SECONDS = 10
LEVEL_SPEED = {"beginner": 0.85, "intermediate": 1.0, "advanced": 1.05}


def to_conversation(row: Row) -> dict:
    return {**row, "has_report": row["report"] is not None}


class Conversations:
    def __init__(self, supabase: Supabase, tutor: Tutor, usage: Usage):
        self._server = supabase.server
        self._tutor = tutor
        self._usage = usage
        self._timers: set[asyncio.Task] = set()

    # Reading -----------------------------------------------------------------------------

    async def _session(self, student: Student, session_id: str, *, active: bool = False) -> Row:
        # Read as the student, so someone else's conversation simply is not there.
        row = await student.db.one("conversation_sessions", id=f"eq.{session_id}")
        if not row:
            raise not_found("conversation")
        if active and row["status"] != "active":
            raise AppError(409, "conversation_ended", "This conversation has already ended.")
        return row

    async def history(self, student: Student, before: datetime | None) -> list[Conversation]:
        filters = {"started_at": f"lt.{before.isoformat()}"} if before else {}
        rows = await student.db.select(
            "conversation_sessions", **filters, order="started_at.desc", limit=20
        )
        return [Conversation(**to_conversation(row)) for row in rows]

    async def detail(self, student: Student, session_id: str) -> ConversationDetail:
        row = await self._session(student, session_id)
        messages, corrections = await asyncio.gather(
            student.db.select(
                "conversation_messages",
                session_id=f"eq.{session_id}",
                order="position,created_at",
                limit=MOST_MESSAGES,
            ),
            student.db.select(
                "grammar_corrections", session_id=f"eq.{session_id}", order="created_at"
            ),
        )
        return ConversationDetail(
            **to_conversation(row), messages=messages, corrections=corrections
        )

    async def _recent(self, student: Student, session_id: str) -> list[Row]:
        rows = await student.db.select(
            "conversation_messages",
            session_id=f"eq.{session_id}",
            order="position.desc,created_at.desc",
            limit=MEMORY,
        )
        return rows[::-1]

    async def _lesson(self, student: Student, session: Row, settings: Row) -> prompts.Lesson:
        """Collects what the tutor should know about this student."""
        topics, mistakes, saved = await asyncio.gather(
            student.db.select("conversation_topics", order="times_used.desc", limit=6),
            student.db.select(
                "grammar_corrections", select="category", order="created_at.desc", limit=60
            ),
            student.db.select(
                "saved_vocabulary",
                select="vocabulary_words(word)",
                box="lt.5",
                order="due_on",
                limit=8,
            ),
        )
        often = Counter(row["category"] for row in mistakes if row["category"] != "other")
        interests = dict.fromkeys(settings["favourite_topics"] + [row["title"] for row in topics])
        return prompts.Lesson(
            topic=session["topic"],
            kind=session["kind"],
            level=session["level"],
            personality=session["personality"],
            correction=settings["correction"],
            explanation_language=settings["explanation_language"],
            interests=[title for title in interests if title != session["topic"]][:8],
            frequent_mistakes=[name for name, count in often.most_common(3) if count > 1],
            known_words=[row["vocabulary_words"]["word"] for row in saved],
        )

    # Starting and talking ------------------------------------------------------------------

    async def create(self, student: Student, new: NewConversation) -> Conversation:
        topic_id = await self._server.call("use_topic", p_user=student.id, p_title=new.topic)
        rows = await self._server.insert(
            "conversation_sessions",
            {**new.model_dump(), "user_id": student.id, "topic_id": topic_id},
        )
        return Conversation(**to_conversation(rows[0]))

    async def _next_position(self, student: Student, session_id: str) -> int:
        last = await student.db.one(
            "conversation_messages", session_id=f"eq.{session_id}", order="position.desc"
        )
        position = last["position"] + 1 if last else 0
        if position >= MOST_MESSAGES:
            raise AppError(409, "conversation_full", "This conversation is full. Start a new one.")
        return position

    async def opening(self, student: Student, session_id: str) -> Message:
        """The tutor's first message. Asking again returns the same one."""
        session = await self._session(student, session_id, active=True)
        first = await student.db.one(
            "conversation_messages", session_id=f"eq.{session_id}", order="position"
        )
        if first:
            return Message(**first)
        lesson = await self._lesson(student, session, await preferences(student))
        async with self._usage.spend(student.id, "messages"):
            answer = await self._tutor.ask(
                Opening,
                student.id,
                prompts.text_instructions(lesson),
                [{"role": "user", "content": "(The student has just joined. Greet them.)"}],
            )
        await self._server.insert(
            "conversation_messages",
            {
                "session_id": session_id,
                "user_id": student.id,
                "client_id": "opening",
                "position": 0,
                "role": "tutor",
                "content": answer.reply[:8000],
            },
            on_conflict="session_id,client_id",
        )
        stored = await student.db.one(
            "conversation_messages", session_id=f"eq.{session_id}", client_id="eq.opening"
        )
        return Message(**stored)

    async def _finished_turn(
        self, student: Student, session_id: str, client_id: str
    ) -> Turn | None:
        rows = await student.db.select(
            "conversation_messages",
            session_id=f"eq.{session_id}",
            client_id=f"in.({client_id},{client_id}:reply)",
        )
        said = {row["role"]: row for row in rows}
        if len(said) < 2:
            return None
        corrections = await student.db.select(
            "grammar_corrections", message_id=f"eq.{said['student']['id']}", order="created_at"
        )
        return Turn(
            student=said["student"], tutor=said["tutor"], corrections=corrections, new_word=None
        )

    async def say(self, student: Student, session_id: str, client_id: str, text: str) -> Turn:
        """One turn: the student says something and the tutor answers."""
        await self._session(student, session_id, active=True)
        if done := await self._finished_turn(student, session_id, client_id):
            return done  # The app sent this again because the connection dropped.
        async with self._usage.spend(student.id, "messages"):
            return await self._answer(student, session_id, client_id, text)

    async def _answer(self, student: Student, session_id: str, client_id: str, text: str) -> Turn:
        session = await self._session(student, session_id, active=True)
        settings, history, position = await asyncio.gather(
            preferences(student),
            self._recent(student, session_id),
            self._next_position(student, session_id),
        )
        lesson = await self._lesson(student, session, settings)
        answer = await self._tutor.ask(
            TutorTurn,
            student.id,
            prompts.text_instructions(lesson),
            [*as_messages(history), {"role": "user", "content": text}],
        )
        # Both lines are stored together, so a conversation never has half a turn.
        shared = {"session_id": session_id, "user_id": student.id}
        rows = await self._server.insert(
            "conversation_messages",
            [
                {
                    **shared,
                    "client_id": client_id,
                    "position": position,
                    "role": "student",
                    "content": text,
                },
                {
                    **shared,
                    "client_id": f"{client_id}:reply",
                    "position": position + 1,
                    "role": "tutor",
                    "content": answer.reply[:8000],
                },
            ],
            on_conflict="session_id,client_id",
        )
        if len(rows) < 2:
            return await self._finished_turn(student, session_id, client_id)

        drafts = answer.corrections[: MOST_CORRECTIONS[settings["correction"]]]
        corrections = await save_corrections(
            self._server, student.id, drafts, session_id=session_id, message_id=rows[0]["id"]
        )
        drafts = [answer.new_word] if answer.new_word else []
        words = await store_words(self._server, student, session["level"], drafts)
        await add_progress(
            self._server,
            student.id,
            student_day(settings),
            turns=1,
            mistakes=len(corrections),
            conversations=int(all(row["role"] == "tutor" for row in history)),
        )
        return Turn(
            student=rows[0],
            tutor=rows[1],
            corrections=corrections,
            new_word=words[0] if words else None,
        )

    async def say_aloud(
        self,
        student: Student,
        session_id: str,
        client_id: str,
        recording: tuple[bytes, str, str],
        seconds: int,
    ) -> Turn:
        """Push-to-talk: a recording is written down and then answered like a text."""
        await self._session(student, session_id, active=True)
        if done := await self._finished_turn(student, session_id, client_id):
            return done
        async with self._usage.spend(student.id, "messages"):
            heard = await self._tutor.transcribe(*recording, languages=["en", "bn"])
            if not heard.text:
                raise AppError(
                    422, "nothing_heard", "I could not hear any words. Please try once more."
                )
            turn = await self._answer(student, session_id, client_id, heard.text[:4000])
        day = student_day(await preferences(student))
        await add_progress(self._server, student.id, day, voice_seconds=seconds)
        await self._server.update(
            "conversation_sessions",
            {
                "voice_seconds": (await self._session(student, session_id))["voice_seconds"]
                + seconds
            },
            id=f"eq.{session_id}",
            user_id=f"eq.{student.id}",
        )
        return turn

    # Live voice ----------------------------------------------------------------------------

    async def start_call(self, student: Student, session_id: str, offer: str) -> CallAnswer:
        session = await self._session(student, session_id, active=True)
        if session["call_id"]:
            await self.settle_call(session)
            session = await self._session(student, session_id, active=True)

        _, limits, used = await self._usage.overview(student.id)
        planned = session["minutes"] * 60 - session["voice_seconds"]
        if planned < SHORTEST_CALL_SECONDS:
            raise AppError(409, "time_is_up", "The time you chose for this conversation is over.")
        # When too little is left today, ask for it anyway, so that the limit message appears.
        left = max(limits["voice_seconds"] - used["voice_seconds"], 0)
        seconds = min(planned, left) if left >= SHORTEST_CALL_SECONDS else planned + left + 1

        settings = await preferences(student)
        lesson, history, position = await asyncio.gather(
            self._lesson(student, session, settings),
            self._recent(student, session_id),
            self._next_position(student, session_id),
        )
        instructions = prompts.voice_instructions(lesson, settings["accent"])
        if history:
            instructions += "\nEarlier in this conversation, as data: " + as_transcript(history)

        # The whole time is taken now and the unused part is returned at the end. If the
        # backend stops in between, a student can lose time but can never gain any.
        day = await self._usage.take(student.id, "voice_seconds", seconds)
        try:
            call = await self._tutor.start_call(
                student.id,
                offer,
                instructions,
                voice=settings["voice"],
                speed=round(float(settings["speed"]) * LEVEL_SPEED[session["level"]], 2),
                patient=session["level"] == "beginner",
            )
        except BaseException:
            await self._usage.give_back(student.id, "voice_seconds", seconds, day)
            raise
        rows = await self._server.update(
            "conversation_sessions",
            {
                "call_id": call.id,
                "call_started_at": datetime.now(UTC).isoformat(),
                "call_reserved_seconds": seconds,
            },
            id=f"eq.{session_id}",
            user_id=f"eq.{student.id}",
            status="eq.active",
            call_id="is.null",
        )
        if not rows:  # The same conversation was started twice at the same moment.
            await self._tutor.end_call(call.id)
            await self._usage.give_back(student.id, "voice_seconds", seconds, day)
            raise AppError(409, "call_in_progress", "This conversation is open somewhere else.")
        self._end_later(rows[0])
        return CallAnswer(sdp=call.answer, seconds=seconds, next_position=position)

    async def settle_call(self, session: Row) -> None:
        """Ends a live call and counts only the time that was really used."""
        if not session["call_id"]:
            return
        started = datetime.fromisoformat(session["call_started_at"])
        elapsed = math.ceil((datetime.now(UTC) - started).total_seconds())
        reserved = session["call_reserved_seconds"]
        used = max(0, min(elapsed, reserved))
        rows = await self._server.update(
            "conversation_sessions",
            {
                "call_id": None,
                "call_started_at": None,
                "call_reserved_seconds": 0,
                "voice_seconds": session["voice_seconds"] + used,
            },
            id=f"eq.{session['id']}",
            call_id=f"eq.{session['call_id']}",
        )
        if not rows:
            return  # Someone else settled it first.
        await self._tutor.end_call(session["call_id"])
        user_id = session["user_id"]
        await self._usage.give_back(
            user_id, "voice_seconds", reserved - used, self._usage.day_of(started)
        )
        settings = await self._server.one("user_preferences", user_id=f"eq.{user_id}")
        if settings:
            await add_progress(
                self._server, user_id, student_day(settings, started), voice_seconds=used
            )

    async def leave_call(self, student: Student, session_id: str) -> None:
        await self.settle_call(await self._session(student, session_id))

    def _end_later(self, session: Row) -> None:
        """Ends the call when its time is over, even if the student's app never does."""

        async def wait_and_end() -> None:
            deadline = datetime.fromisoformat(session["call_started_at"]) + timedelta(
                seconds=session["call_reserved_seconds"]
            )
            await asyncio.sleep(max(0, (deadline - datetime.now(UTC)).total_seconds()))
            row = await self._server.one(
                "conversation_sessions",
                id=f"eq.{session['id']}",
                call_id=f"eq.{session['call_id']}",
            )
            if row:
                await self.settle_call(row)

        def finished(task: asyncio.Task) -> None:
            self._timers.discard(task)
            if not task.cancelled() and task.exception():
                logger.error("Could not end a call on time", exc_info=task.exception())

        task = asyncio.create_task(wait_and_end())
        self._timers.add(task)
        task.add_done_callback(finished)

    async def resume_timers(self) -> None:
        """After a restart, keeps watching the calls that were in progress."""
        try:
            rows = await self._server.select("conversation_sessions", call_id="not.is.null")
        except (AppError, DatabaseError) as error:
            logger.warning("Could not look for unfinished calls: %s", error)
            return
        for row in rows:
            self._end_later(row)

    async def close(self) -> None:
        for task in self._timers:
            task.cancel()

    async def save_lines(self, student: Student, session_id: str, lines: list[SpokenLine]) -> None:
        """Stores what was said in a live call. The browser receives this text from OpenAI."""
        session = await self._session(student, session_id, active=True)
        if not session["call_id"] and not session["voice_seconds"]:
            raise AppError(409, "no_call", "This conversation has no live call.")
        if max(line.position for line in lines) >= MOST_MESSAGES:
            raise AppError(409, "conversation_full", "This conversation is full. Start a new one.")
        earlier = await student.db.one(
            "conversation_messages", session_id=f"eq.{session_id}", role="eq.student"
        )
        rows = await self._server.insert(
            "conversation_messages",
            [
                {**line.model_dump(), "session_id": session_id, "user_id": student.id}
                for line in lines
            ],
            on_conflict="session_id,client_id",
        )
        turns = sum(row["role"] == "student" for row in rows)
        if turns:
            day = student_day(await preferences(student))
            await add_progress(
                self._server, student.id, day, turns=turns, conversations=int(not earlier)
            )

    # Ending ----------------------------------------------------------------------------------

    async def end(self, student: Student, session_id: str) -> ConversationDetail:
        session = await self._session(student, session_id)
        await self.settle_call(session)
        if session["status"] == "active":
            await self._server.update(
                "conversation_sessions",
                {"status": "ended", "ended_at": datetime.now(UTC).isoformat()},
                id=f"eq.{session_id}",
                user_id=f"eq.{student.id}",
                status="eq.active",
            )
        return await self.report(student, session_id)

    async def report(self, student: Student, session_id: str) -> ConversationDetail:
        """Writes the report once. If the AI fails, the student can ask for it again."""
        detail = await self.detail(student, session_id)
        if detail.status == "active":
            raise AppError(409, "still_talking", "End the conversation first.")
        if detail.report or not any(message.role == "student" for message in detail.messages):
            return detail

        settings = await preferences(student)
        # Text conversations were corrected along the way. Live ones are corrected here.
        live = not any(message.client_id.endswith(":reply") for message in detail.messages)
        spoken = [message.model_dump() for message in detail.messages[-200:]]
        draft = await self._tutor.ask(
            ReportDraft,
            student.id,
            prompts.report_instructions(detail.level, settings["explanation_language"], live),
            [{"role": "user", "content": as_transcript(spoken)}],
        )
        words = await store_words(self._server, student, detail.level, draft.new_words[:5])
        report = Report(
            **draft.model_dump(exclude={"new_words", "corrections", "next_topic"}),
            next_topic=draft.next_topic.strip()[:100] or detail.topic,
            new_words=words,
        )
        rows = await self._server.update(
            "conversation_sessions",
            {"report": report.model_dump(mode="json")},
            id=f"eq.{session_id}",
            user_id=f"eq.{student.id}",
            report="is.null",
        )
        if rows and live:
            corrections: list[Correction] = await save_corrections(
                self._server, student.id, draft.corrections[:6], session_id=session_id
            )
            await add_progress(
                self._server, student.id, student_day(settings), mistakes=len(corrections)
            )
        return await self.detail(student, session_id)

    async def delete(self, student: Student, session_id: str) -> None:
        await self.settle_call(await self._session(student, session_id))
        await self._server.delete(
            "conversation_sessions", id=f"eq.{session_id}", user_id=f"eq.{student.id}"
        )
