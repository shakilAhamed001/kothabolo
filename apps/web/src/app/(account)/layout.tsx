import { Logo } from "@/components/logo";
import { TutorAvatar } from "@/components/tutor-avatar";

export default function AccountLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-5 py-3 sm:px-10">
        <Logo />
        <main className="mx-auto w-full max-w-md flex-1 content-center py-10">{children}</main>
      </div>
      <div className="hidden flex-col items-center justify-center gap-10 bg-primary-soft p-12 lg:flex">
        <TutorAvatar className="w-56" />
        <p className="max-w-sm text-center text-3xl leading-snug font-bold text-balance">
          Speak English. Build Confidence.
        </p>
      </div>
    </div>
  );
}
