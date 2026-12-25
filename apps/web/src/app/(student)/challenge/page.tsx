import type { Metadata } from "next";
import { ChallengePage } from "@/components/challenge";

export const metadata: Metadata = { title: "Daily challenge" };

export default function Challenge() {
  return <ChallengePage />;
}
