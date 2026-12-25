import type { Metadata } from "next";
import { TopicPage } from "@/components/topic-picker";

export const metadata: Metadata = { title: "Topics" };

export default function Topics() {
  return <TopicPage />;
}
