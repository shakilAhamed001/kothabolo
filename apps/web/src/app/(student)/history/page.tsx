import type { Metadata } from "next";
import { HistoryPage } from "@/components/history";

export const metadata: Metadata = { title: "Your conversations" };

export default function History() {
  return <HistoryPage />;
}
