import { MessagesSquare, Mic } from "lucide-react";
import type { Metadata } from "next";
import { TopicCards } from "@/components/topic-cards";
import { TutorAvatar } from "@/components/tutor-avatar";
import { ButtonLink } from "@/components/ui/button";
import { categories, topics } from "@/lib/practice";

export const metadata: Metadata = { title: "Home" };

// One idea from each category, so the first screen always shows some variety.
const ideas = categories.map(({ id }) => topics.find(({ category }) => category === id)!);

export default function Dashboard() {
  return (
    <>
      <section className="flex flex-col gap-6 rounded-[2rem] bg-ink p-7 text-white sm:flex-row sm:items-center sm:gap-10 sm:p-10">
        <TutorAvatar className="w-24 shrink-0 sm:w-36" />
        <div>
          <h1 className="text-3xl sm:text-5xl">What shall we talk about?</h1>
          <p className="mt-2 text-lg text-blue-100">Any topic is fine, even a strange one.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <ButtonLink href="/topics">
              <MessagesSquare aria-hidden className="size-5" /> Choose a topic
            </ButtonLink>
            <ButtonLink href="/practice" look="soft">
              <Mic aria-hidden className="size-5" /> Test my microphone
            </ButtonLink>
          </div>
        </div>
      </section>
      <section className="mt-12">
        <h2 className="mb-4 text-2xl">Ideas to start with</h2>
        <TopicCards topics={ideas} />
      </section>
    </>
  );
}
