import type { Metadata } from "next";
import { PronunciationPage } from "@/components/pronunciation";

export const metadata: Metadata = { title: "Pronunciation" };

export default function Pronunciation() {
  return <PronunciationPage />;
}
