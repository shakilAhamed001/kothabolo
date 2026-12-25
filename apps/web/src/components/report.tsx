"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback } from "react";
import type { ConversationDetail } from "@/lib/client";
import { inMinutes, levels, nameOf } from "@/lib/practice";
import { api } from "@/lib/session";
import { useAction, useLoad } from "@/lib/use-load";
import { CorrectionCard } from "./correction-card";
import { longDate } from "./history";
import { Button, ButtonLink } from "./ui/button";
import { Card } from "./ui/section";
import { Loaded, Loading, Problem } from "./ui/state";
import { WordCard } from "./word-card";

export function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const result = useLoad(useCallback(() => api.conversation(id), [id]));
  return (
    <Loaded result={result}>
      {(detail) => <Report key={id} detail={detail} onChange={result.setData} />}
    </Loaded>
  );
}

const Points = ({ title, points }: { title: string; points: string[] }) => (
  <Card>
    <h2 className="text-xl">{title}</h2>
    <ul className="mt-2 list-disc space-y-2 pl-5">
      {points.map((point) => (
        <li key={point}>{point}</li>
      ))}
    </ul>
  </Card>
);

function Report({ detail, onChange }: { detail: ConversationDetail; onChange: (detail: ConversationDetail) => void }) {
  const { id, topic, level, started_at, voice_seconds, messages, corrections, report, status } = detail;
  const router = useRouter();
  const writing = useAction();
  const deleting = useAction();
  const spoke = messages.some(({ role }) => role === "student");

  return (
    <div className="max-w-4xl">
      <h1 className="text-4xl break-words sm:text-5xl">{topic}</h1>
      <p className="mt-2 text-lg text-muted">
        {longDate(started_at)}, {nameOf(levels, level).toLowerCase()}
        {voice_seconds > 0 && `, ${inMinutes(voice_seconds)} spoken`}
      </p>

      {status === "active" && (
        <ButtonLink href={`/tutor/${id}`} className="mt-6">
          Continue this conversation
        </ButtonLink>
      )}
      {status === "ended" && !spoke && (
        <p className="mt-6 text-lg">There is no report, because you did not say anything this time.</p>
      )}
      {status === "ended" && spoke && !report && (
        <div className="mt-6 space-y-3">
          {writing.busy ? (
            <Loading>Writing your report…</Loading>
          ) : (
            <>
              <p className="text-lg">Your report is not written yet.</p>
              {writing.error && <Problem>{writing.error}</Problem>}
              <Button onClick={() => writing.run(async () => onChange(await api.writeReport(id)))}>
                Write my report
              </Button>
            </>
          )}
        </div>
      )}

      {report && (
        <>
          <p className="mt-6 text-xl">{report.summary}</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Points title="What went well" points={report.strengths} />
            <Points title="What to work on" points={report.improvements} />
            <Card>
              <h2 className="text-xl">Fluency</h2>
              <p className="mt-2">{report.fluency}</p>
              <p className="mt-2 text-base text-muted">An estimate from your words, not an official score.</p>
            </Card>
            <Card className="flex flex-col items-start">
              <h2 className="text-xl">Talk about this next</h2>
              <p className="mt-2 text-lg font-semibold break-words">{report.next_topic}</p>
              <p className="mb-4 text-muted">{report.next_reason}</p>
              <ButtonLink look="soft" className="mt-auto" href={`/topics?topic=${encodeURIComponent(report.next_topic)}`}>
                Start with this topic
              </ButtonLink>
            </Card>
          </div>
        </>
      )}

      {corrections.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-2xl">Corrections</h2>
          <div className="grid gap-3 md:grid-cols-2 md:items-start">
            {corrections.map((correction) => (
              <CorrectionCard key={correction.id} correction={correction} />
            ))}
          </div>
        </section>
      )}
      {report && report.better_expressions.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-2xl">Say it even better</h2>
          <dl className="divide-y divide-line">
            {report.better_expressions.map(({ said, better }) => (
              <div key={said} className="grid gap-1 py-3 md:grid-cols-2 md:gap-6">
                <dt className="text-muted">You said: {said}</dt>
                <dd className="font-semibold">{better}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {report && report.new_words.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-2xl">Words for this topic</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {report.new_words.map((word) => (
              <li key={word.id}>
                <WordCard word={word} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {messages.length > 0 && (
        <details className="mt-10 border-t border-line pt-2">
          <summary className="flex min-h-12 cursor-pointer items-center text-xl font-bold">
            Read the whole conversation
          </summary>
          <dl className="space-y-3">
            {messages.map(({ id: key, role, content }) => (
              <div key={key}>
                <dt className="font-semibold text-muted">{role === "student" ? "You" : "Tutor"}</dt>
                <dd className="whitespace-pre-wrap">{content}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      <details className="mt-6 border-t border-line pt-2">
        <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Delete this conversation</summary>
        <p className="mb-3">The conversation, its report and its corrections disappear forever.</p>
        {deleting.error && <Problem>{deleting.error}</Problem>}
        <Button
          look="danger"
          disabled={deleting.busy}
          onClick={() =>
            deleting.run(async () => {
              await api.deleteConversation(id);
              router.replace("/history");
            })
          }
        >
          Delete it
        </Button>
      </details>
    </div>
  );
}
