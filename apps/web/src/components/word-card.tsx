"use client";

import { Bookmark, BookmarkCheck, Volume2 } from "lucide-react";
import { useState } from "react";
import type { Word } from "@/lib/client";
import { api, useMe } from "@/lib/session";
import { useSpeech } from "@/lib/speech";
import { useAction } from "@/lib/use-load";
import { Button } from "./ui/button";

export function ListenButton({ text }: { text: string }) {
  const [{ preferences }] = useMe();
  const { say } = useSpeech(preferences);
  return (
    <button
      type="button"
      aria-label={`Listen to ${text}`}
      onClick={() => say(text)}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft text-link hover:bg-line"
    >
      <Volume2 aria-hidden className="size-5" />
    </button>
  );
}

/** A word with everything about it, and a button to keep it. */
export function WordCard({ word, onChange }: { word: Word; onChange?: (saved: boolean) => void }) {
  const [saved, setSaved] = useState(word.saved);
  const { busy, error, run } = useAction();
  const toggle = () =>
    run(async () => {
      await (saved ? api.removeWord(word.id) : api.saveWord(word.id));
      setSaved(!saved);
      onChange?.(!saved);
    });

  return (
    <article className="flex h-full flex-col rounded-3xl border border-line bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl break-words">{word.word}</h3>
          <p className="text-muted">{word.phonetic}</p>
        </div>
        <ListenButton text={word.word} />
      </div>
      <p className="mt-2">{word.meaning}</p>
      <p lang="bn">{word.bangla}</p>
      <p className="mt-2 text-muted">{word.example}</p>
      {word.synonyms.length > 0 && (
        <p className="mt-2 text-base">
          <span className="font-semibold">Similar: </span>
          {word.synonyms.join(", ")}
        </p>
      )}
      {word.antonyms.length > 0 && (
        <p className="text-base">
          <span className="font-semibold">Opposite: </span>
          {word.antonyms.join(", ")}
        </p>
      )}
      <div className="mt-auto pt-4">
        <Button look={saved ? "plain" : "soft"} className="w-full" disabled={busy} aria-pressed={saved} onClick={toggle}>
          {saved ? <BookmarkCheck aria-hidden className="size-5" /> : <Bookmark aria-hidden className="size-5" />}
          {saved ? "Saved" : "Save this word"}
        </Button>
        {error && (
          <p role="alert" className="mt-2 text-danger">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}
