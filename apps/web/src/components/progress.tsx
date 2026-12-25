"use client";

import type { Progress } from "@/lib/client";
import { count, inMinutes, mistakes } from "@/lib/practice";
import { api } from "@/lib/session";
import { useLoad } from "@/lib/use-load";
import { BarChart, type Bar } from "./bar-chart";
import { TutorAvatar } from "./tutor-avatar";
import { ButtonLink } from "./ui/button";
import { Card, Stat, Title } from "./ui/section";
import { Loaded } from "./ui/state";

const loadProgress = async () => {
  const [progress, patterns] = await Promise.all([api.progress(), api.patterns()]);
  return { progress, patterns };
};

// Days arrive as "2026-12-25". Noon avoids a different date in other time zones.
const shortDay = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

const speaking = (days: Progress["days"]): Bar[] =>
  days.slice(-14).map(({ day, voice_seconds }) => ({
    label: shortDay(day),
    value: voice_seconds / 60,
    detail: `${inMinutes(voice_seconds)} spoken`,
  }));

/** Mistakes for every ten things the student said, week by week. Weeks without practice are left out. */
function accuracy(days: Progress["days"]): Bar[] {
  const weeks: Bar[] = [];
  for (let start = 0; start < days.length; start += 7) {
    const week = days.slice(start, start + 7);
    const turns = week.reduce((sum, day) => sum + day.turns, 0);
    const wrong = week.reduce((sum, day) => sum + day.mistakes, 0);
    if (!turns) continue;
    const rate = Math.round((wrong / turns) * 100) / 10;
    weeks.push({
      label: shortDay(week[0].day),
      value: rate,
      detail: `${count(wrong, "mistake")} in ${count(turns, "answer")}`,
    });
  }
  return weeks;
}

export function ProgressPage() {
  const result = useLoad(loadProgress);
  return (
    <Loaded result={result}>
      {({ progress, patterns }) => {
        const started = progress.days.some((day) =>
          Object.entries(day).some(([name, value]) => name !== "day" && Number(value) > 0),
        );
        if (!started && progress.longest_streak === 0) return <Empty />;
        const weeks = accuracy(progress.days);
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
                  bars={speaking(progress.days)}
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
