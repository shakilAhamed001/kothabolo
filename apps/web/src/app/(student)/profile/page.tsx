import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Profile" };

export default function Profile() {
  return (
    <section className="max-w-lg">
      <h1 className="text-4xl sm:text-5xl">Profile</h1>
      <p className="mt-3 text-lg text-muted">
        You are not logged in. With an account, KothaBolo remembers your level, your tutor and your
        progress on every device.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <ButtonLink href="/register">Create an account</ButtonLink>
        <ButtonLink href="/login" look="soft">
          Log in
        </ButtonLink>
      </div>
    </section>
  );
}
