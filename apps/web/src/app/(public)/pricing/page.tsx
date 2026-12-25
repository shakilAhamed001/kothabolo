import type { Metadata } from "next";
import { PlanTable } from "@/components/plan-table";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Pricing" };

export default function Pricing() {
  return (
    <div className="mx-auto max-w-4xl px-5 pt-8 md:pt-14">
      <h1 className="text-4xl sm:text-5xl">Start free. Every feature is included.</h1>
      <p className="mt-4 mb-6 text-xl text-muted">The plans differ only in how much you can use each day.</p>
      <Notice>
        Pro and Premium are not for sale yet and have no price, so there is nothing to pay today. Everyone
        starts on the Free plan. The limits may change.
      </Notice>
      <div className="mt-10">
        <PlanTable />
      </div>
      <ButtonLink href="/register" className="mt-10">
        Start free
      </ButtonLink>
    </div>
  );
}
