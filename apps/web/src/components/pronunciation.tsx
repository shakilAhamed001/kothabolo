"use client";

import { Volume2 } from "lucide-react";
import { useState } from "react";
import type { PronunciationResult } from "@/lib/client";
import { another, MAX_TOPIC_LENGTH, sentences } from "@/lib/practice";
import { api, useMe } from "@/lib/session";
import { useSpeech } from "@/lib/speech";
import { useAction, useLoad } from "@/lib/use-load";
import { RecordButton } from "./record-button";
import { Button } from "./ui/button";
import { inputStyle } from "./ui/field";
import { Card, Title } from "./ui/section";
import { Loading, Problem } from "./ui/state";

const looks: Record<string, string> = {
  understood: "text-success",
  unclear: "text-warning underline decoration-dotted underline-offset-4",
  different: "text-danger underline underline-offset-4",
  missing: "text-danger line-through",
};

export function PronunciationPage() {
  const [{ preferences }] = useMe();
  const { say, stop } = useSpeech(preferences);
  const list = sentences[preferences.level];
  const [target, setTarget] = useState(list[0]);
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const { busy, error, run } = useAction();
  const history = useLoad(api.pronunciationAttempts);

  const change = (text: string) => {
    setTarget(text);
    setResult(null);
  };

  return (
    <>
      <Title about="Listen, say the same sentence, and see which words were understood.">Pronunciation</Title>
      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <Card>
          <label htmlFor="target" className="mb-1.5 block font-semibold">
            Sentence to practise
          </label>
          <textarea
            id="target"
            rows={2}
            maxLength={MAX_TOPIC_LENGTH * 2}
            value={target}
            onChange={(event) => change(event.target.value)}
            className={`${inputStyle} py-3 text-xl font-semibold`}
          />
          <div className="mt-2 mb-4 grid grid-cols-2 gap-2">
            <Button look="soft" onClick={() => say(target)}>
              <Volume2 aria-hidden className="size-5" /> Listen
            </Button>
            <Button look="soft" onClick={() => change(another(list, target))}>
              Another one
            </Button>
          </div>
          {busy ? (
            <Loading>Listening to your recording…</Loading>
          ) : (
            <RecordButton
              label="Say it"
              disabled={!/[a-z]/i.test(target)}
              onRecording={(recording) => {
                stop();
                void run(async () => {
                  setResult(await api.pronounce(target.trim(), recording));
                  history.reload();
                });
              }}
            />
          )}
          {error && (
            <div className="mt-4">
              <Problem>{error}</Problem>
            </div>
          )}
          <div aria-live="polite">{result && !busy && <Result result={result} />}</div>
        </Card>
        <section>
          <h2 className="mb-3 text-2xl">Your last attempts</h2>
          {history.error && <Problem retry={history.reload}>{history.error}</Problem>}
          {history.data?.length === 0 && <p className="text-muted">Your attempts will appear here.</p>}
          <ul className="divide-y divide-line">
            {history.data?.slice(0, 12).map((attempt) => (
              <li key={attempt.id} className="flex items-center justify-between gap-4 py-2">
                <button
                  type="button"
                  className="min-h-11 text-left font-semibold hover:text-link"
                  onClick={() => change(attempt.target)}
                >
                  {attempt.target}
                </button>
                <span className="shrink-0 text-muted">{attempt.understood_percent}% understood</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

function Result({ result: { words, heard, understood_percent } }: { result: PronunciationResult }) {
  const hard = words.filter(({ result }) => result !== "understood");
  return (
    <div className="mt-6 border-t border-line pt-5">
      <p className="text-2xl leading-relaxed font-bold">
        {words.map(({ word, result }, index) => (
          <span key={index}>
            <span className={looks[result]}>
              {word}
              {result !== "understood" && <span className="sr-only"> ({result})</span>}
            </span>{" "}
          </span>
        ))}
      </p>
      <p className="mt-2 text-lg font-semibold">{understood_percent}% of the words were understood</p>
      <ul className="mt-2 space-y-1">
        {hard.map(({ word, result, heard: instead }, index) => (
          <li key={index}>
            <strong>{word}</strong>:{" "}
            {result === "missing"
              ? "I did not hear this word."
              : result === "different"
                ? instead
                  ? `I heard “${instead}”.`
                  : "I heard something else here."
                : "I was not sure about this word. Say it slowly and clearly."}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-muted">I heard: “{heard}”</p>
      <p className="mt-3 text-base text-ink/75">
        This is an estimate from speech recognition, not an official score. Noise and your microphone can
        change it.
      </p>
    </div>
  );
}
