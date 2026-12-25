import type { Metadata } from "next";
import { GrammarPage } from "@/components/grammar";

export const metadata: Metadata = { title: "Grammar" };

export default function Grammar() {
  return <GrammarPage />;
}
