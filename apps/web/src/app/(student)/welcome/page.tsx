import type { Metadata } from "next";
import { WelcomePage } from "@/components/settings";

export const metadata: Metadata = { title: "Welcome" };

export default function Welcome() {
  return <WelcomePage />;
}
