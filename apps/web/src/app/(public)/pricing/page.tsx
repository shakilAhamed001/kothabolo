import { Check } from "lucide-react";
import type { Metadata } from "next";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Pricing" };

const plans = [
  {
    name: "Free",
    about: "To start speaking",
    features: ["A daily amount of conversation", "Basic corrections", "A starter word list"],
  },
  {
    name: "Pro",
    about: "For regular practice",
    features: ["More conversation every day", "Every tutor personality", "Detailed conversation reports", "Full learning tools"],
  },
  {
    name: "Premium",
    about: "For big goals",
    features: ["The highest daily limits", "Everything in Pro", "Advanced progress analysis"],
  },
];

export default function Pricing() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 md:pt-14">
      <h1 className="text-4xl sm:text-5xl">Start free. Pay only if you want more.</h1>
      <div className="mt-6 max-w-2xl">
        <Notice>
          Prices and exact limits are not decided yet, and there is nothing to buy today. This is what
          each plan is meant to include.
        </Notice>
      </div>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {plans.map(({ name, about, features }) => (
          <section key={name} className="rounded-3xl bg-card p-7 shadow-soft">
            <h2 className="text-2xl">{name}</h2>
            <p className="text-muted">{about}</p>
            <ul className="mt-5 space-y-3">
              {features.map((feature) => (
                <li key={feature} className="flex gap-2.5">
                  <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-secondary" />
                  {feature}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
