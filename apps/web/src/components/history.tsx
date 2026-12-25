"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Conversation } from "@/lib/client";
import { inMinutes, levels, nameOf } from "@/lib/practice";
import { api } from "@/lib/session";
import { useAction, useLoad } from "@/lib/use-load";
import { Button, ButtonLink } from "./ui/button";
import { Title } from "./ui/section";
import { Loaded, Problem } from "./ui/state";

const PAGE = 20;
const loadFirst = () => api.conversations();

export const longDate = (moment: string) =>
  new Date(moment).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export function HistoryPage() {
  const first = useLoad(loadFirst);
  return (
    <>
      <Title>Your conversations</Title>
      <Loaded result={first}>{(list) => <List key={list[0]?.id} first={list} />}</Loaded>
    </>
  );
}

function List({ first }: { first: Conversation[] }) {
  const [more, setMore] = useState<Conversation[]>([]);
  const [finished, setFinished] = useState(first.length < PAGE);
  const { busy, error, run } = useAction();
  const all = [...first, ...more];

  if (all.length === 0) {
    return (
      <>
        <p className="mb-5 text-lg text-muted">You have not talked yet. Your conversations stay here.</p>
        <ButtonLink href="/topics">Choose a topic</ButtonLink>
      </>
    );
  }
  return (
    <>
      <ul className="max-w-3xl divide-y divide-line">
        {all.map(({ id, topic, level, started_at, status, voice_seconds }) => (
          <li key={id}>
            <Link
              href={status === "active" ? `/tutor/${id}` : `/history/${id}`}
              className="flex items-center justify-between gap-4 rounded-2xl px-2 py-4 hover:bg-primary-soft"
            >
              <span>
                <span className="block text-lg font-bold break-words">{topic}</span>
                <span className="text-muted">
                  {longDate(started_at)}, {nameOf(levels, level).toLowerCase()}
                  {voice_seconds > 0 && `, ${inMinutes(voice_seconds)} spoken`}
                  {status === "active" && ", not finished"}
                </span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
      {error && <Problem>{error}</Problem>}
      {!finished && (
        <Button
          look="soft"
          className="mt-4"
          disabled={busy}
          onClick={() =>
            run(async () => {
              const next = await api.conversations(all.at(-1)!.started_at);
              setMore([...more, ...next]);
              setFinished(next.length < PAGE);
            })
          }
        >
          {busy ? "Loading…" : "Show older conversations"}
        </Button>
      )}
    </>
  );
}
