"use client";

import { CircleCheck } from "lucide-react";
import { useState } from "react";
import type { GrammarResult } from "@/lib/client";
import { count, mistakes } from "@/lib/practice";
import { api } from "@/lib/session";
import { useAction, useLoad } from "@/lib/use-load";
import { CorrectionCard } from "./correction-card";
import { Button } from "./ui/button";
import { inputStyle } from "./ui/field";
import { Card, Title } from "./ui/section";
import { Loaded, Problem } from "./ui/state";

export function GrammarPage() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<GrammarResult | null>(null);
  const { busy, error, run } = useAction();
  const patterns = useLoad(api.patterns);

  function check(event: React.FormEvent) {
    event.preventDefault();
    void run(async () => {
      setResult(await api.checkGrammar(text.trim()));
      patterns.reload();
    });
  }

  return (
    <>
      <Title about="Write a sentence. See what to change, and why.">Grammar</Title>
      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <Card>
          <form onSubmit={check}>
            <label htmlFor="grammar-text" className="mb-1.5 block font-semibold">
              Your sentence
            </label>
            <textarea
              id="grammar-text"
              rows={4}
              required
              maxLength={1000}
              placeholder="Yesterday I go to the market."
              value={text}
              onChange={(event) => setText(event.target.value)}
              className={`${inputStyle} py-3`}
            />
            <Button type="submit" className="mt-3 w-full" disabled={busy || !text.trim()}>
              {busy ? "Checking…" : "Check it"}
            </Button>
          </form>
          {error && (
            <div className="mt-4">
              <Problem>{error}</Problem>
            </div>
          )}
          <div aria-live="polite" className="mt-5 space-y-4">
            {result && !busy && (
              <>
                <p className="flex gap-2 text-lg font-semibold">
                  {result.is_correct && <CircleCheck aria-hidden className="mt-0.5 size-6 text-success" />}
                  {result.is_correct ? "This is correct." : result.corrected}
                </p>
                {result.natural_version !== result.corrected && (
                  <p>
                    <span className="font-semibold">More natural: </span>
                    {result.natural_version}
                  </p>
                )}
                {result.corrections.map((correction) => (
                  <CorrectionCard key={correction.id} correction={correction} />
                ))}
              </>
            )}
          </div>
        </Card>
        <section>
          <h2 className="mb-3 text-2xl">Mistakes you repeat</h2>
          <Loaded result={patterns}>
            {(list) =>
              list.length === 0 ? (
                <p className="text-muted">
                  Nothing yet. Mistakes from your conversations and from this page are counted here.
                </p>
              ) : (
                <ul className="space-y-5">
                  {list.map(({ category, count: times, latest }) => (
                    <li key={category}>
                      <p className="mb-2 flex justify-between gap-4 font-semibold">
                        {mistakes[category]}
                        <span className="shrink-0 font-normal text-muted">{count(times, "time")}</span>
                      </p>
                      <CorrectionCard correction={latest} />
                    </li>
                  ))}
                </ul>
              )
            }
          </Loaded>
        </section>
      </div>
    </>
  );
}
