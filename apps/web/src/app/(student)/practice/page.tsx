import {
  BookA, BriefcaseBusiness, Coffee, Handshake, SpellCheck, Trophy, Volume2, type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { MicrophoneCheck } from "@/components/microphone-check";
import { ButtonLink } from "@/components/ui/button";
import { Title } from "@/components/ui/section";

export const metadata: Metadata = { title: "Practice" };

const activities: [string, string, string, LucideIcon][] = [
  ["/practice/daily", "Daily conversation", "Act out ordinary situations", Coffee],
  ["/practice/interview", "Interview practice", "Answer real interview questions", Handshake],
  ["/practice/business", "Business English", "Meetings, calls and presentations", BriefcaseBusiness],
  ["/challenge", "Daily challenge", "One speaking task a day", Trophy],
  ["/grammar", "Grammar", "Check a sentence and learn the rule", SpellCheck],
  ["/vocabulary", "Vocabulary", "Save words and review them", BookA],
  ["/pronunciation", "Pronunciation", "Listen, repeat and compare", Volume2],
];

export default function Practice() {
  return (
    <>
      <Title>Practice</Title>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="flex flex-col items-start justify-center rounded-[2rem] bg-panel p-7 text-white sm:p-10">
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
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {activities.map(([href, name, about, Icon]) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full gap-4 rounded-3xl border border-line bg-card p-5 transition-colors hover:border-primary"
            >
              <Icon aria-hidden className="mt-0.5 size-6 shrink-0 text-secondary" />
              <span>
                <span className="block text-lg leading-snug font-bold">{name}</span>
                <span className="text-muted">{about}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
