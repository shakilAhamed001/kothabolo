import type { Metadata } from "next";
import { TutorAvatar } from "@/components/tutor-avatar";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Progress" };

export default function Progress() {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center py-10 text-center">
      <TutorAvatar className="w-32" />
      <h1 className="mt-8 text-4xl">Nothing to show yet</h1>
      <p className="mt-3 text-lg text-muted">
        After your first conversation, this page will show your speaking time, your streak and the
        mistakes you are fixing. Every number will come from your own practice.
      </p>
      <ButtonLink href="/topics" className="mt-6">
        Choose a topic
      </ButtonLink>
    </section>
  );
}
