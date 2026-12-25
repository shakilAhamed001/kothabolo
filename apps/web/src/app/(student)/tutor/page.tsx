import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MicrophoneCheck } from "@/components/microphone-check";
import { TutorAvatar } from "@/components/tutor-avatar";
import { Notice } from "@/components/ui/notice";
import { choicesUrl, levels, readChoices } from "@/lib/practice";

export const metadata: Metadata = { title: "Tutor" };

async function Session({ searchParams }: Pick<PageProps<"/tutor">, "searchParams">) {
  const choices = readChoices(await searchParams);
  if (!choices.topic) redirect("/topics");
  const level = levels.find(({ id }) => id === choices.level)!;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h1 className="text-3xl break-words sm:text-4xl">{choices.topic}</h1>
        <Link
          href={choicesUrl("/topics", choices)}
          className="flex min-h-11 items-center font-semibold text-primary underline"
        >
          Change
        </Link>
      </div>
      <p className="text-muted">
        {level.name}, {choices.minutes} minutes, {choices.mode}
      </p>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section
          aria-label="Tutor"
          className="flex min-h-96 flex-col items-center justify-center rounded-[2rem] bg-primary-soft p-6"
        >
          {choices.mode === "voice" ? <MicrophoneCheck /> : <TutorAvatar className="w-44 sm:w-56" />}
        </section>
        <section aria-label="Conversation" className="rounded-[2rem] bg-card p-6 shadow-soft">
          <h2 className="mb-4 text-xl">Conversation</h2>
          <Notice>
            The tutor is not connected yet, so this conversation cannot start. When it opens, everything
            you both say will appear here, with corrections.
          </Notice>
        </section>
      </div>
    </>
  );
}

export default function Tutor({ searchParams }: PageProps<"/tutor">) {
  return (
    <Suspense fallback={<p className="text-muted">Getting ready…</p>}>
      <Session searchParams={searchParams} />
    </Suspense>
  );
}
