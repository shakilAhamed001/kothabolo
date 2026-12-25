"use client";

import { count, hasPractised, inMinutes, minutesByDay, mistakes, mistakesByWeek } from "@/lib/practice";
import { api } from "@/lib/session";
import { useLoad } from "@/lib/use-load";
import { BarChart } from "./bar-chart";
import { TutorAvatar } from "./tutor-avatar";
import { ButtonLink } from "./ui/button";
import { Card, Stat, Title } from "./ui/section";
import { Loaded } from "./ui/state";

const loadProgress = async () => {
  const [progress, patterns] = await Promise.all([api.progress(), api.patterns()]);
  return { progress, patterns };
};

export function ProgressPage() {
  const result = useLoad(loadProgress);
  return (
    <Loaded result={result}>
      {({ progress, patterns }) => {
        if (!hasPractised(progress)) return <Empty />;
        const weeks = mistakesByWeek(progress.days);
        const most = Math.max(...patterns.map((pattern) => pattern.count));
        return (
          <>
            <Title about="Every number comes from your own practice.">Progress</Title>
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Stat name="Days in a row">{progress.current_streak}</Stat>
              <Stat name="Best streak">{count(progress.longest_streak, "day")}</Stat>
              <Stat name="Time spoken">{inMinutes(progress.total_voice_seconds)}</Stat>
              <Stat name="Conversations">{progress.total_conversations}</Stat>
              <Stat name="Things you said">{progress.total_turns}</Stat>
              <Stat name="Words saved">{progress.saved_words}</Stat>
              <Stat name="Words learned">{progress.learned_words}</Stat>
              <Stat name="Challenges done">{progress.total_challenges}</Stat>
            </dl>
            <div className="mt-6 grid gap-4 lg:grid-cols-2 lg:items-start">
              <Card>
                <BarChart
                  title="Minutes spoken, last 14 days"
                  unit="min"
                  bars={minutesByDay(progress.days)}
                  goal={{ value: progress.daily_goal_minutes, label: "Your goal" }}
                />
              </Card>
              {weeks.length > 1 && (
                <Card>
                  <BarChart title="Mistakes in every 10 answers, by week" unit="mistakes" bars={weeks} />
                </Card>
              )}
              {patterns.length > 0 && (
                <Card>
                  <h2 className="text-xl">What you get wrong most</h2>
                  <ul className="mt-3 space-y-3">
                    {patterns.map((pattern) => (
                      <li key={pattern.category}>
                        <p className="flex justify-between gap-4">
                          {mistakes[pattern.category]}
                          <span className="text-muted">{count(pattern.count, "time")}</span>
                        </p>
                        <div
                          aria-hidden
                          className="mt-1 h-2.5 rounded-r bg-primary"
                          style={{ width: `${(pattern.count / most) * 100}%` }}
                        />
                      </li>
                    ))}
                  </ul>
                  <ButtonLink href="/grammar" look="soft" className="mt-5">
                    See the rules
                  </ButtonLink>
                </Card>
              )}
            </div>
            <ButtonLink href="/history" look="soft" className="mt-6">
              Read your conversation reports
            </ButtonLink>
          </>
        );
      }}
    </Loaded>
  );
}

function Empty() {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center py-10 text-center">
      <TutorAvatar className="w-32" />
      <h1 className="mt-8 text-4xl">Nothing to show yet</h1>
      <p className="mt-3 text-lg text-muted">
        After your first conversation, this page shows your speaking time, your streak and the mistakes you
        are fixing.
      </p>
      <ButtonLink href="/topics" className="mt-6">
        Choose a topic
      </ButtonLink>
    </section>
  );
}
