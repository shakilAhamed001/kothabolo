import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { StudentNav } from "@/components/student-nav";

export default function StudentLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-28 md:pb-16">
      <header className="flex items-center justify-between py-3">
        <Logo />
        <Suspense>
          <StudentNav />
        </Suspense>
      </header>
      <main className="pt-4 md:pt-8">{children}</main>
    </div>
  );
}
