import type { Metadata } from "next";
import { TalkPage } from "@/components/talk";

export const metadata: Metadata = { title: "Talk" };

export default function Tutor() {
  return <TalkPage />;
}
