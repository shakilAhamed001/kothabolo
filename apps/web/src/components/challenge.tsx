"use client";

import { useState } from "react";
import type { Completion, Recording } from "@/lib/client";
import { clock, count } from "@/lib/practice";
import { api } from "@/lib/session";
import { useAction, useLoad } from "@/lib/use-load";
import { CorrectionCard } from "./correction-card";
import { RecordButton } from "./record-button";
import { Button } from "./ui/button";
import { inputStyle } from "./ui/field";
import { Card, Title } from "./ui/section";
import { Loaded, Loading, Problem } from "./ui/state";

export function ChallengePage() {
  const today = useLoad(api.todaysChallenge);
  const history = useLoad(api.finishedChallenges);

  return (
    <>
      <Title about="One small speaking task a day. There is a new one tomorrow.">Daily challenge</Title>
      <Loaded result={today}>
        {({ challenge, completion }) => (
          <Card className="max-w-3xl">
            <h2 className="text-2xl">{challenge.title}</h2>
            <p className="mt-2 text-lg">{challenge.instructions}</p>
            {completion ? (
              <Feedback completion={completion} />
            ) : (
              <Answer
                seconds={challenge.seconds}
                onDone={(done) => {
                  today.setData({ challenge, completion: done });
                  history.reload();
                }}
              />
            )}
          </Card>
        )}
      </Loaded>
      {history.data && history.data.length > 1 && (
        <section className="mt-12 max-w-3xl">
          <h2 className="mb-3 text-2xl">Earlier challenges</h2>
          {history.data.slice(1).map((done) => (
            <details key={done.day} className="border-t border-line py-2">
              <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 font-semibold">
                {done.challenge.title}
                <span className="shrink-0 font-normal text-muted">{done.day}</span>
              </summary>
              <Feedback completion={done} />
            </details>
          ))}
        </section>
      )}
    </>
  );
}

function Answer({ seconds, onDone }: { seconds: number; onDone: (completion: Completion) => void }) {
  const [text, setText] = useState("");
  const { busy, error, run } = useAction();
  const aloud = (recording: Recording) => run(async () => onDone(await api.answerChallengeAloud(recording)));
  const written = () => run(async () => onDone(await api.answerChallenge(text.trim())));

  if (busy) return <Loading>The tutor is listening to your answer…</Loading>;
  return (
    <div className="mt-6 space-y-4">
      <p className="text-muted">Try to speak for about {clock(seconds)} minutes.</p>
      {error && <Problem>{error}</Problem>}
      <RecordButton label="Record my answer" onRecording={aloud} />
      <details open={text !== "" || undefined}>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-link">
          I can’t speak now. Let me write.
        </summary>
        <label htmlFor="challenge-text" className="sr-only">
          Your answer
        </label>
        <textarea
          id="challenge-text"
          rows={5}
          maxLength={1000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className={`${inputStyle} py-3`}
        />
        <p className="mb-2 text-muted">{count(text.trim() ? text.trim().split(/\s+/).length : 0, "word")}</p>
        <Button onClick={written} disabled={!text.trim()}>
          Send my answer
        </Button>
      </details>
    </div>
  );
}

function Feedback({ completion: { answer, feedback } }: { completion: Completion }) {
  return (
    <div className="mt-5 space-y-5">
      <div>
        <h3 className="text-lg">You said</h3>
        <p className="text-muted">{answer}</p>
      </div>
      <div>
        <h3 className="text-lg">What went well</h3>
        <p>{feedback.praise}</p>
      </div>
      <div>
        <h3 className="text-lg">Try this next time</h3>
        <p>{feedback.advice}</p>
      </div>
      <div>
        <h3 className="text-lg">A better version of your answer</h3>
        <p>{feedback.better_answer}</p>
      </div>
      {feedback.corrections.map((correction) => (
        <CorrectionCard key={correction.id} correction={correction} />
      ))}
    </div>
  );
}
