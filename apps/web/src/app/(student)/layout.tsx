import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { StudentGate } from "@/components/student-gate";
import { StudentNav } from "@/components/student-nav";
import { Loading } from "@/components/ui/state";

export default function StudentLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-28 md:pb-16">
      <header className="flex items-center justify-between py-3">
        <Logo />
        <Suspense>
          <StudentNav />
        </Suspense>
      </header>
      <main className="pt-4 md:pt-8">
        <Suspense fallback={<Loading>Opening KothaBolo…</Loading>}>
          <StudentGate>{children}</StudentGate>
        </Suspense>
      </main>
    </div>
  );
}
