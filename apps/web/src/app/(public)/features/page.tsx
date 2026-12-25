import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { available } from "@/lib/availability";

export const metadata: Metadata = { title: "Features" };

const groups = [
  {
    title: "Speak",
    features: [
      ["Talk About Anything", "Type any topic. The tutor asks its next question based on what you just said."],
      ["Voice or text", "Speak out loud, or type when you can’t. Either way you get a transcript."],
      ["Interviews and business", "Practise answers, meetings and emails before the real thing."],
      ["Daily challenge", "One small speaking task a day, such as describing your hometown in two minutes."],
    ],
  },
  {
    title: "Improve",
    features: [
      ["Corrections that explain", "See your sentence, the better sentence and the reason, in simple words."],
      ["Your own word list", "Save words you meet in conversation and review them with flashcards and quizzes."],
      ["Pronunciation", "Listen, repeat and hear which words were hard to understand."],
    ],
  },
  {
    title: "See your progress",
    features: [
      ["Conversation reports", "What you did well, what to fix, and what to practise next."],
      ["Real numbers only", "Speaking time, streaks and repeated mistakes, counted from your own practice."],
    ],
  },
];

export default function Features() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 md:pt-14">
      <h1 className="text-4xl sm:text-5xl">Everything points to one goal: you, speaking</h1>
      {!available.tutor && (
        <div className="mt-6 max-w-2xl">
          <Notice>These features are planned and being built now. None of them are open yet.</Notice>
        </div>
      )}
      {groups.map(({ title, features }) => (
        <section key={title} className="mt-12 grid gap-4 border-t border-line pt-6 md:grid-cols-[14rem_1fr]">
          <h2 className="text-2xl text-primary">{title}</h2>
          <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
            {features.map(([name, about]) => (
              <div key={name}>
                <dt className="text-lg font-bold">{name}</dt>
                <dd className="mt-1 text-muted">{about}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <ButtonLink href="/topics" className="mt-12">
        See the topics
      </ButtonLink>
    </div>
  );
}
