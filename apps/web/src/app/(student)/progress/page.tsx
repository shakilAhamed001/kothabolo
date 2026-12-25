import type { Metadata } from "next";
import { ProgressPage } from "@/components/progress";

export const metadata: Metadata = { title: "Progress" };

export default function Progress() {
  return <ProgressPage />;
}
