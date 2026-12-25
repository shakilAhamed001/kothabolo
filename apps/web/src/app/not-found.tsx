import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-start justify-center gap-4 px-5">
      <Logo />
      <h1 className="text-4xl">This page does not exist</h1>
      <p className="text-lg text-muted">The address may be wrong, or the page may have moved.</p>
      <ButtonLink href="/">Go to the home page</ButtonLink>
    </main>
  );
}
