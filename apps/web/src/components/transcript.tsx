"use client";

import { useEffect, useRef } from "react";
import type { Line } from "@/lib/use-conversation";
import { CorrectionCard } from "./correction-card";
import { WordCard } from "./word-card";

type Props = { lines: Line[]; waiting?: string | null; thinking?: boolean };

const bubble = "w-fit max-w-[88%] rounded-3xl px-5 py-3 break-words whitespace-pre-wrap";
const student = `${bubble} ml-auto rounded-br-md bg-primary-soft`;
const tutor = `${bubble} rounded-bl-md bg-page`;

/** Everything that was said, with corrections under the line that they belong to. */
export function Transcript({ lines, waiting, thinking }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const last = lines.at(-1);

  // Follows the conversation, unless the student scrolled up to read something again.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const nearEnd = element.scrollHeight - element.scrollTop - element.clientHeight < 400;
    if (nearEnd) element.scrollTop = element.scrollHeight;
  }, [last?.text, last?.corrections, waiting, thinking]);

  return (
    <div ref={box} role="log" aria-label="Conversation" tabIndex={0} className="max-h-[60dvh] space-y-3 overflow-y-auto">
      {lines.map((line) => (
        <div key={line.id} className="space-y-2">
          <p className={line.role === "student" ? student : tutor}>
            <span className="sr-only">{line.role === "student" ? "You: " : "Tutor: "}</span>
            {line.text}
          </p>
          {line.corrections.length > 0 && (
            <div className="ml-auto max-w-[88%] space-y-2">
              {line.corrections.map((correction) => (
                <CorrectionCard key={correction.id} correction={correction} />
              ))}
            </div>
          )}
          {line.newWord && (
            <div className="max-w-[88%]">
              <WordCard word={line.newWord} />
            </div>
          )}
        </div>
      ))}
      {waiting && <p className={`${student} opacity-70`}>{waiting}</p>}
      {thinking && (
        <p role="status" className={`${tutor} text-muted`}>
          The tutor is thinking…
        </p>
      )}
    </div>
  );
}
