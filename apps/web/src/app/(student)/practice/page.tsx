import type { Metadata } from "next";
import { MicrophoneCheck } from "@/components/microphone-check";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Practice" };

const coming = [
  ["Daily conversation", "Short talks about ordinary life"],
  ["Interview practice", "Answer real interview questions"],
  ["Business English", "Meetings, calls and presentations"],
  ["Daily challenge", "One speaking task a day"],
  ["Grammar", "Check a sentence and learn the rule"],
  ["Vocabulary", "Save words and review them"],
  ["Pronunciation", "Listen, repeat and compare"],
];

export default function Practice() {
  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Practice</h1>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section className="flex flex-col items-start justify-center rounded-[2rem] bg-ink p-7 text-white sm:p-10">
          <h2 className="text-3xl">Talk about anything</h2>
          <p className="mt-2 mb-6 text-lg text-blue-100">
            Choose a topic, your level and how long you want to talk.
          </p>
          <ButtonLink href="/topics">Choose a topic</ButtonLink>
        </section>
        <section aria-label="Microphone test" className="rounded-[2rem] bg-primary-soft p-7">
          <MicrophoneCheck />
        </section>
      </div>
      <section className="mt-12">
        <h2 className="text-2xl">Coming later</h2>
        <dl className="mt-3 divide-y divide-line">
          {coming.map(([name, about]) => (
            <div key={name} className="grid py-3 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="font-bold">{name}</dt>
              <dd className="text-muted">{about}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
