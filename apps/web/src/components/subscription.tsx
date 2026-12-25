"use client";

import { inMinutes, plans } from "@/lib/practice";
import { api } from "@/lib/session";
import { useLoad } from "@/lib/use-load";
import { longDate } from "./history";
import { PlanTable } from "./plan-table";
import { Card, Title } from "./ui/section";
import { Notice } from "./ui/notice";
import { Loaded } from "./ui/state";

const usageNames: Record<string, string> = {
  messages: "Messages to the tutor",
  voice_seconds: "Live voice",
  checks: "Grammar, pronunciation and challenge checks",
};
const amount = (kind: string, value: number) => (kind === "voice_seconds" ? inMinutes(value) : String(value));

export function SubscriptionPage() {
  const result = useLoad(api.subscription);
  return (
    <>
      <Title>Your plan</Title>
      <Loaded result={result}>
        {({ plan, current_period_end, today }) => (
          <div className="max-w-3xl space-y-8">
            <Card>
              <h2 className="text-2xl">{plans.find(({ id }) => id === plan)?.name}</h2>
              {current_period_end && plan !== "free" && (
                <p className="text-muted">Until {longDate(current_period_end)}</p>
              )}
              <h3 className="mt-5 mb-2 text-lg">Used today</h3>
              <ul className="space-y-4">
                {today.map(({ kind, used, limit }) => (
                  <li key={kind}>
                    <p className="flex justify-between gap-4">
                      <span className="font-semibold">{usageNames[kind]}</span>
                      <span className="shrink-0">
                        {amount(kind, used)} of {amount(kind, limit)}
                      </span>
                    </p>
                    <progress
                      aria-label={usageNames[kind]}
                      max={limit}
                      value={used}
                      className="h-2.5 w-full accent-primary"
                    />
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-muted">Everything starts again at midnight, Bangladesh time.</p>
            </Card>
            <Notice>Pro and Premium are not for sale yet. There is nothing to pay today.</Notice>
            <PlanTable />
          </div>
        )}
      </Loaded>
    </>
  );
}
