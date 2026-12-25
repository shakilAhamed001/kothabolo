"use client";

import { ArrowRight, Flame } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, useMe } from "@/lib/session";
import { categories, count, inMinutes, MAX_TOPIC_LENGTH, mistakes, topics } from "@/lib/practice";
import { useLoad } from "@/lib/use-load";
import { TopicCards } from "./topic-cards";
import { TutorAvatar } from "./tutor-avatar";
import { Button, ButtonLink } from "./ui/button";
import { inputStyle } from "./ui/field";
import { Card } from "./ui/section";
import { Loaded } from "./ui/state";

// One idea from each category, so the first screen always shows some variety.
const ideas = categories.map(({ id }) => topics.find(({ category }) => category === id)!);

const loadHome = async () => {
  const [progress, conversations, challenge, patterns] = await Promise.all([
    api.progress(),
    api.conversations(),
    api.todaysChallenge(),
    api.patterns(),
  ]);
  return { progress, conversations, challenge, patterns };
};
type Home = Awaited<ReturnType<typeof loadHome>>;

export function DashboardPage() {
  const [me] = useMe();
  const router = useRouter();
  const home = useLoad(loadHome);

  return (
    <>
      <section className="flex flex-col gap-6 rounded-[2rem] bg-panel p-7 text-white sm:flex-row sm:items-center sm:gap-10 sm:p-10">
        <TutorAvatar className="w-24 shrink-0 sm:w-36" />
        <form
          className="w-full"
          onSubmit={(event) => {
            event.preventDefault();
            const topic = String(new FormData(event.currentTarget).get("topic"));
            router.push(`/topics?topic=${encodeURIComponent(topic)}`);
          }}
        >
          <h1 className="text-3xl sm:text-5xl">
            <label htmlFor="dashboard-topic">
              {me.display_name ? `${me.display_name}, what` : "What"} shall we talk about?
            </label>
          </h1>
          <div className="mt-6 flex max-w-xl flex-col gap-2 text-ink sm:flex-row">
            <input
              id="dashboard-topic"
              name="topic"
              required
              maxLength={MAX_TOPIC_LENGTH}
              autoComplete="off"
              placeholder="Any topic, even a strange one"
              className={inputStyle}
            />
            <Button type="submit" className="shrink-0">
              Continue <ArrowRight aria-hidden className="size-5" />
            </Button>
          </div>
        </form>
      </section>
      <div className="mt-6">
        <Loaded result={home}>{(data) => <Today home={data} />}</Loaded>
      </div>
      <section className="mt-12">
        <h2 className="mb-4 text-2xl">Ideas to start with</h2>
        <TopicCards topics={ideas} />
      </section>
    </>
  );
}

function Today({ home: { progress, conversations, challenge, patterns } }: { home: Home }) {
  const open = conversations.find(({ status }) => status === "active");
  const spoken = progress.days.at(-1)!.voice_seconds;
  const goal = progress.daily_goal_minutes * 60;
  const [pattern] = patterns;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Card>
        <h2 className="text-xl">Today</h2>
        <p className="mt-2 text-3xl font-bold">{inMinutes(spoken)} spoken</p>
        <progress
          aria-label="Today’s speaking goal"
          max={goal}
          value={Math.min(spoken, goal)}
          className="mt-3 h-3 w-full accent-primary"
        />
        <p className="mt-1 text-muted">
          {spoken >= goal ? "You reached your goal." : `Your goal is ${progress.daily_goal_minutes} min.`}
        </p>
        <p className="mt-3 flex items-center gap-2 font-semibold">
          <Flame aria-hidden className="size-5 text-warning" />
          {progress.current_streak
            ? `${count(progress.current_streak, "day")} in a row`
            : "Practise today to start a streak"}
        </p>
      </Card>
      <Card className="flex flex-col items-start">
        <h2 className="text-xl">Daily challenge</h2>
        <p className="mt-2 font-semibold">{challenge.challenge.title}</p>
        <p className="mb-4 text-muted">{challenge.challenge.instructions}</p>
        <ButtonLink href="/challenge" look="soft" className="mt-auto">
          {challenge.completion ? "Done. See your feedback" : "Try it"}
        </ButtonLink>
      </Card>
      {open ? (
        <Card className="flex flex-col items-start">
          <h2 className="text-xl">Not finished yet</h2>
          <p className="mt-2 mb-4 font-semibold break-words">{open.topic}</p>
          <ButtonLink href={`/tutor/${open.id}`} look="soft" className="mt-auto">
            Continue
          </ButtonLink>
        </Card>
      ) : (
        <Card className="flex flex-col items-start">
          <h2 className="text-xl">Work on this</h2>
          {pattern ? (
            <>
              <p className="mt-2 font-semibold">{mistakes[pattern.category]}</p>
              <p className="mb-4 text-muted">
                {count(pattern.count, "mistake")} so far. The latest: {pattern.latest.corrected}
              </p>
              <ButtonLink href="/grammar" look="soft" className="mt-auto">
                See the rule
              </ButtonLink>
            </>
          ) : (
            <p className="mt-2 text-muted">After a conversation, the mistakes you repeat appear here.</p>
          )}
        </Card>
      )}
      {conversations.length > 0 && (
        <Link
          href="/history"
          className="flex min-h-11 items-center font-semibold text-link underline md:col-span-2 lg:col-span-3"
        >
          All your conversations
        </Link>
      )}
    </div>
  );
}
