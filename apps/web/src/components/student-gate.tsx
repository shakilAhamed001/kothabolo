"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "@/lib/session";
import { Loading, Problem } from "./ui/state";

/** Pages inside this need a login. Everyone else goes to the login page first, then comes back. */
export function StudentGate({ children }: { children: React.ReactNode }) {
  const { session, retry } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const out = session.status === "out";

  useEffect(() => {
    if (out) {
      const next = pathname + window.location.search;
      // An email link that is too old comes back with "error" after the #.
      const badLink = window.location.hash.includes("error") ? "&error=link" : "";
      router.replace(`/login?next=${encodeURIComponent(next)}${badLink}`);
    }
  }, [out, pathname, router]);

  if (session.status === "problem") {
    return (
      <div className="max-w-lg py-10">
        <Problem retry={retry}>{session.message}</Problem>
      </div>
    );
  }
  if (session.status !== "in") return <Loading>Opening KothaBolo…</Loading>;
  // The key clears everything on screen when another student logs in on this computer.
  return <div key={session.me.id}>{children}</div>;
}
