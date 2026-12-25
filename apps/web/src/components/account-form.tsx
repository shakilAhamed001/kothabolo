"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/client";
import { useSession } from "@/lib/session";
import { useAction } from "@/lib/use-load";
import { Button } from "./ui/button";
import { Field } from "./ui/field";
import { Notice } from "./ui/notice";
import { Loading, Problem } from "./ui/state";

const fields = {
  name: { label: "Your name", autoComplete: "name", type: "text", maxLength: 80 },
  email: { label: "Email", autoComplete: "email", type: "email" },
  password: { label: "Password", autoComplete: "current-password", type: "password" },
  newPassword: {
    label: "New password",
    autoComplete: "new-password",
    type: "password",
    minLength: 8,
    maxLength: 72,
    hint: "At least 8 characters",
  },
};

/** Supabase's own messages are written for developers. */
const explanations: Record<string, string> = {
  invalid_credentials: "That email and password do not match. Check both and try again.",
  email_not_confirmed: "Your email is not confirmed yet. Open the link we sent you, then log in.",
  user_already_exists: "There is already an account with this email. Log in instead.",
  email_address_invalid: "This email address cannot be used. Check the spelling.",
  email_address_not_authorized:
    "The email service of KothaBolo is not set up for this address yet. Please contact support.",
  weak_password: "This password is too easy to guess. Use a longer one.",
  same_password: "Choose a password that is different from your old one.",
  over_email_send_rate_limit: "Too many emails were sent. Wait an hour, then try again.",
  over_request_rate_limit: "Too many tries. Wait a few minutes, then try again.",
  signup_disabled: "New accounts are closed at the moment.",
};

function check({ error }: { error: { code?: string; status?: number } | null }) {
  if (!error) return;
  const text = explanations[error.code ?? ""];
  throw new ApiError(
    error.code ?? "login_failed",
    text ?? (error.status ? "This did not work. Please try again." : "KothaBolo could not be reached. Check your connection."),
  );
}

/** Only addresses inside this website, so a link can never send a student somewhere else. */
export function safeNext(next: string | null) {
  return next && /^\/(?![/\\])/.test(next) ? next : "/dashboard";
}

type Values = Record<keyof typeof fields, string>;
type Auth = SupabaseClient["auth"];

const kinds = {
  login: {
    ask: ["email", "password"],
    action: "Log in",
    run: async (auth: Auth, { email, password }: Values) => {
      check(await auth.signInWithPassword({ email, password }));
      return null; // The page moves on as soon as the student is logged in.
    },
  },
  register: {
    ask: ["name", "email", "newPassword"],
    action: "Create account",
    run: async (auth: Auth, { name, email, newPassword }: Values) => {
      const result = await auth.signUp({
        email,
        password: newPassword,
        options: { data: { name }, emailRedirectTo: `${window.location.origin}/welcome` },
      });
      check(result);
      return result.data.session
        ? null
        : "Check your email. We sent you a link that opens your account. If you already have an account with this email, log in instead.";
    },
  },
  forgot: {
    ask: ["email"],
    action: "Send the link",
    run: async (auth: Auth, { email }: Values) => {
      check(await auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` }));
      return "If there is an account with this email, a link is on its way. Look in your spam folder too.";
    },
  },
} satisfies Record<string, unknown>;

export function AccountForm({ kind }: { kind: keyof typeof kinds }) {
  const { session, auth, googleIsOn, retry } = useSession();
  const router = useRouter();
  const params = useSearchParams();
  const next = kind === "register" ? "/welcome" : safeNext(params.get("next"));
  const { busy, error, run } = useAction();
  const [sent, setSent] = useState("");
  const { ask, action, run: submit } = kinds[kind];
  const loggedIn = session.status === "in";

  useEffect(() => {
    if (loggedIn) router.replace(next);
  }, [loggedIn, next, router]);

  if (session.status === "problem") return <Problem retry={retry}>{session.message}</Problem>;
  if (loggedIn) return <Loading>Opening KothaBolo…</Loading>;
  if (sent) return <Notice>{sent}</Notice>;

  // The link in an email can be too old. Supabase then adds the reason to the address.
  const linkFailed = params.has("error_code") || params.has("error");

  return (
    <form
      // POST keeps a password out of the web address if this is sent before the page is ready.
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget)) as Values;
        void run(async () => setSent((await submit(auth!, values)) ?? ""));
      }}
    >
      <fieldset disabled={busy || !auth} className="space-y-5">
        {linkFailed && !error && <Problem>That link no longer works. Please try again.</Problem>}
        {ask.map((id) => (
          <Field key={id} name={id} required {...fields[id as keyof typeof fields]} />
        ))}
        {kind === "register" && (
          <label className="flex items-center gap-3">
            <input type="checkbox" name="adult" required className="size-6 shrink-0 accent-primary" />
            I am 18 or older
          </label>
        )}
        {error && <Problem>{error}</Problem>}
        <Button type="submit" className="w-full">
          {busy ? "One moment…" : action}
        </Button>
        {googleIsOn && kind !== "forgot" && (
          <p className="text-muted">If you continue with Google, you confirm that you are 18 or older.</p>
        )}
        {googleIsOn && kind !== "forgot" && (
          <Button
            look="soft"
            className="w-full"
            onClick={() =>
              void run(async () =>
                check(
                  await auth!.signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: `${window.location.origin}${next}` },
                  }),
                ),
              )
            }
          >
            Continue with Google
          </Button>
        )}
      </fieldset>
    </form>
  );
}

/** Opened from the link in the "reset your password" email. */
export function NewPasswordForm() {
  const { session, auth, recovering, finishRecovering, retry } = useSession();
  const router = useRouter();
  const { busy, error, run } = useAction();

  if (session.status === "problem") return <Problem retry={retry}>{session.message}</Problem>;
  if (session.status === "loading") return <Loading>Checking your link…</Loading>;
  if (!recovering) {
    return <Problem>This link is too old or was already used. Ask for a new one.</Problem>;
  }
  return (
    <form
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const password = String(new FormData(event.currentTarget).get("newPassword"));
        void run(async () => {
          check(await auth!.updateUser({ password }));
          finishRecovering();
          router.replace("/dashboard");
        });
      }}
    >
      <fieldset disabled={busy} className="space-y-5">
        <Field name="newPassword" required {...fields.newPassword} />
        {error && <Problem>{error}</Problem>}
        <Button type="submit" className="w-full">
          {busy ? "One moment…" : "Save new password"}
        </Button>
      </fieldset>
    </form>
  );
}
