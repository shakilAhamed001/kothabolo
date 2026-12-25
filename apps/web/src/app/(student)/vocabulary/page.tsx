import type { Metadata } from "next";
import { VocabularyPage } from "@/components/vocabulary";

export const metadata: Metadata = { title: "Vocabulary" };

export default function Vocabulary() {
  return <VocabularyPage />;
}
