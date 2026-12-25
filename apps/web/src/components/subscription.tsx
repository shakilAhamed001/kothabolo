"use client";

import { longDate, plans, usageAmount, usageNames } from "@/lib/practice";
import { api } from "@/lib/session";
import { useLoad } from "@/lib/use-load";
import { PlanTable } from "./plan-table";
import { Meter } from "./ui/meter";
import { Card, Title } from "./ui/section";
import { Notice } from "./ui/notice";
import { Loaded } from "./ui/state";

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
                        {usageAmount(kind, used)} of {usageAmount(kind, limit)}
                      </span>
                    </p>
                    <Meter label={usageNames[kind]} max={limit} value={used} />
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
