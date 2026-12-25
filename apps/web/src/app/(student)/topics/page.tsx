import type { Metadata } from "next";
import { Suspense } from "react";
import { TopicPicker } from "@/components/topic-picker";
import { choicesUrl, readChoices } from "@/lib/practice";

export const metadata: Metadata = { title: "Topics" };

async function Picker({ searchParams }: Pick<PageProps<"/topics">, "searchParams">) {
  const initial = readChoices(await searchParams);
  // The key resets the form when a link opens this page with a different topic.
  return <TopicPicker key={choicesUrl("", initial)} initial={initial} />;
}

export default function Topics({ searchParams }: PageProps<"/topics">) {
  return (
    <>
      <h1 className="mb-6 text-4xl sm:text-5xl">Talk about anything</h1>
      <Suspense fallback={<p className="text-muted">Loading topics…</p>}>
        <Picker searchParams={searchParams} />
      </Suspense>
    </>
  );
}
