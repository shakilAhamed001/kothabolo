import type { Metadata } from "next";
import { SubscriptionPage } from "@/components/subscription";

export const metadata: Metadata = { title: "Your plan" };

export default function Subscription() {
  return <SubscriptionPage />;
}
