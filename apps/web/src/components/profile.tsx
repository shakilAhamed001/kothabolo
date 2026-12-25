"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api, useMe, useSession } from "@/lib/session";
import { useAction } from "@/lib/use-load";
import { Button } from "./ui/button";
import { Field } from "./ui/field";
import { Card, Title } from "./ui/section";
import { Problem } from "./ui/state";

const links = [
  ["/settings", "Settings", "Your tutor, corrections, voice and colours"],
  ["/history", "Your conversations", "Read reports and transcripts again"],
  ["/subscription", "Your plan", "What you can use each day"],
];

export function ProfilePage() {
  const [me, setMe] = useMe();
  const { auth } = useSession();
  const saving = useAction();
  const [saved, setSaved] = useState(false);

  return (
    <div className="max-w-2xl">
      <Title>Profile</Title>
      <Card>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const name = String(new FormData(event.currentTarget).get("name")).trim();
            void saving.run(async () => {
              setMe(await api.rename(name));
              setSaved(true);
            });
          }}
        >
          <Field
            label="Your name"
            name="name"
            required
            pattern=".*\S.*"
            maxLength={80}
            autoComplete="name"
            defaultValue={me.display_name}
            onChange={() => setSaved(false)}
            hint="The tutor and your home page use this name."
          />
          {saving.error && <Problem>{saving.error}</Problem>}
          <Button type="submit" disabled={saving.busy}>
            {saved ? "Saved" : "Save"}
          </Button>
        </form>
      </Card>
      <ul className="my-6 divide-y divide-line">
        {links.map(([href, name, about]) => (
          <li key={href}>
            <Link href={href} className="flex items-center justify-between gap-4 rounded-2xl px-2 py-4 hover:bg-primary-soft">
              <span>
                <span className="block text-lg font-bold">{name}</span>
                <span className="text-muted">{about}</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
      <Button look="soft" onClick={() => void auth?.signOut({ scope: "local" })}>
        Log out
      </Button>
      <section className="mt-12 border-t border-line pt-6">
        <h2 className="text-2xl">Your data</h2>
        <Danger
          title="Delete my learning data"
          about="Removes every conversation, correction, saved word and all progress. Your account, name and settings stay."
          onConfirm={api.deleteLearningData}
        />
        <Danger
          title="Delete my account"
          about="Removes your account and everything in it, forever."
          onConfirm={async () => {
            await api.deleteAccount();
            await auth?.signOut({ scope: "local" });
          }}
        />
      </section>
    </div>
  );
}

/** Something that cannot be undone. The student types DELETE first. */
function Danger({ title, about, onConfirm }: { title: string; about: string; onConfirm: () => Promise<void> }) {
  const [word, setWord] = useState("");
  const [done, setDone] = useState(false);
  const { busy, error, run } = useAction();
  return (
    <details className="border-b border-line py-1">
      <summary className="flex min-h-12 cursor-pointer items-center font-semibold">{title}</summary>
      <div className="space-y-3 pb-4">
        <p>{about}</p>
        {done ? (
          <p role="status" className="font-semibold">
            Done. It has been deleted.
          </p>
        ) : (
          <>
            <Field
              label="Type DELETE to confirm"
              autoComplete="off"
              value={word}
              onChange={(event) => setWord(event.target.value)}
            />
            {error && <Problem>{error}</Problem>}
            <Button
              look="danger"
              disabled={busy || word.trim().toUpperCase() !== "DELETE"}
              onClick={() =>
                run(async () => {
                  await onConfirm();
                  setDone(true);
                })
              }
            >
              {title}
            </Button>
          </>
        )}
      </div>
    </details>
  );
}
