import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Logo } from "@/components/logo";
import { SetupStatus } from "@/components/setup-status";

export const metadata: Metadata = { title: "Setup status" };

/** For the developer only. It does not exist on the live website. */
export default function SetupPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-lg space-y-6 px-5 py-10">
      <Logo />
      <SetupStatus />
    </main>
  );
}
