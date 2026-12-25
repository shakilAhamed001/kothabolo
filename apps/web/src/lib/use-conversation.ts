// Edit this file in contracts/, then run "npm run sync" to copy it into both apps.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  messageOf, type Client, type ConversationDetail, type Correction, type Recording, type Turn, type Word,
} from "./client";

/** One line of the transcript. */
export type Line = {
  id: string;
  position: number;
  role: "student" | "tutor";
  text: string;
  corrections: Correction[];
  newWord?: Word;
};

const byPosition = (lines: Line[]) => [...lines].sort((a, b) => a.position - b.position);

export const newId = () =>
  Array.from({ length: 24 }, () => Math.floor(Math.random() * 36).toString(36)).join("");

function linesOf(detail: ConversationDetail): Line[] {
  return byPosition(
    detail.messages.map((message) => ({
      id: message.client_id,
      position: message.position,
      role: message.role as Line["role"],
      text: message.content,
      corrections: detail.corrections.filter(({ message_id }) => message_id === message.id),
    })),
  );
}

/** What the student tried to say. It is kept until the tutor answers, so nothing gets lost. */
type Attempt = { id: string; text: string } | { id: string; recording: Recording };

/**
 * The transcript of one conversation, plus talking by text and by push-to-talk.
 * A live call adds its own lines with "put".
 */
export function useConversation(api: Client, detail: ConversationDetail, onReply: (text: string) => void) {
  const [lines, setLines] = useState(() => linesOf(detail));
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [step, setStep] = useState<"ready" | "thinking" | "failed">("ready");
  const [error, setError] = useState("");
  const busy = useRef(false);
  const reply = useRef(onReply);
  useEffect(() => {
    reply.current = onReply;
  });

  const put = useCallback((line: Pick<Line, "id" | "role" | "text" | "position">) => {
    setLines((current) => {
      const others = current.filter(({ id }) => id !== line.id);
      return byPosition([...others, { corrections: [], ...line }]);
    });
  }, []);

  const work = useCallback(async (job: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setStep("thinking");
    try {
      await job();
      setStep("ready");
    } catch (problem) {
      setError(messageOf(problem));
      setStep("failed");
    } finally {
      busy.current = false;
    }
  }, []);

  const deliver = useCallback(
    (next: Attempt) => {
      setAttempt(next);
      return work(async () => {
        const turn: Turn =
          "text" in next
            ? await api.say(detail.id, next.id, next.text)
            : await api.sayAloud(detail.id, next.id, next.recording);
        const { student, tutor } = turn;
        put({ id: student.client_id, role: "student", text: student.content, position: student.position });
        put({ id: tutor.client_id, role: "tutor", text: tutor.content, position: tutor.position });
        setLines((current) =>
          current.map((line) =>
            line.id === student.client_id
              ? { ...line, corrections: turn.corrections, newWord: turn.new_word ?? undefined }
              : line,
          ),
        );
        setAttempt(null);
        reply.current(tutor.content);
      });
    },
    [api, detail.id, put, work],
  );

  /** The tutor speaks first. Asking again never creates a second greeting. */
  const open = useCallback(
    () =>
      work(async () => {
        const message = await api.opening(detail.id);
        put({ id: message.client_id, role: "tutor", text: message.content, position: message.position });
        reply.current(message.content);
      }),
    [api, detail.id, put, work],
  );

  return {
    lines,
    put,
    open,
    step,
    error,
    /** Text that is on its way or failed. */
    waiting: attempt && "text" in attempt ? attempt.text : null,
    say: (text: string) => deliver({ id: newId(), text }),
    sayAloud: (recording: Recording) => deliver({ id: newId(), recording }),
    retry: () => (attempt ? deliver(attempt) : open()),
    /** Forget a failed message, for example to record it again. */
    giveUp: () => {
      setAttempt(null);
      setStep("ready");
    },
  };
}
