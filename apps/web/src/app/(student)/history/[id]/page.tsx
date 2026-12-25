import type { Metadata } from "next";
import { ReportPage } from "@/components/report";

export const metadata: Metadata = { title: "Conversation report" };

export default function Report() {
  return <ReportPage />;
}
