"use client";

import { createClient as createSupabase, type SupabaseClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useMemo, useState } from "react";
import { createClient, messageOf, type Me } from "./client";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** Supabase handles passwords and logins. Everything else goes through our own backend. */
let auth: SupabaseClient["auth"] | null = null;
/** Is "Continue with Google" switched on in Supabase? */
let googleIsOn = false;

export const api = createClient({
  url: () => API_URL,
  token: async () => (await auth?.getSession())?.data.session?.access_token ?? null,
  onLoggedOut: () => void auth?.signOut({ scope: "local" }),
});

async function connect() {
  if (auth) return auth;
  const { supabase_url: url, supabase_publishable_key: key } = await api.config();
  const settings = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
    .then((response) => response.json())
    .catch(() => null);
  googleIsOn = settings?.external?.google === true;
  auth ??= createSupabase(url, key).auth;
  return auth;
}

export type Session =
  | { status: "loading" }
  | { status: "problem"; message: string }
  | { status: "out" }
  | { status: "in"; me: Me };

type Value = {
  session: Session;
  auth: SupabaseClient["auth"] | null;
  googleIsOn: boolean;
  /** True after the student opened the link in a "reset your password" email. */
  recovering: boolean;
  finishRecovering: () => void;
  setMe: (me: Me) => void;
  retry: () => void;
};

const SessionContext = createContext<Value | null>(null);

export function useSession() {
  const value = use(SessionContext);
  if (!value) throw new Error("useSession needs SessionProvider");
  return value;
}

/** For the pages behind the login. StudentGate makes sure that there is a student. */
export function useMe(): [Me, (me: Me) => void] {
  const { session, setMe } = useSession();
  if (session.status !== "in") throw new Error("useMe needs StudentGate");
  return [session.me, setMe];
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session>({ status: "loading" });
  const [connection, setConnection] = useState<SupabaseClient["auth"] | null>(null);
  const [recovering, setRecovering] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const router = useRouter();

  useEffect(() => {
    let current = true;
    let unsubscribe = () => {};
    let user: string | null = null;

    const fail = (error: unknown) => {
      if (current) setSession({ status: "problem", message: messageOf(error) });
    };

    async function open(id: string) {
      if (user === id) return; // Supabase also reports refreshed tokens. Nothing changed then.
      user = id;
      try {
        const me = await api.me();
        if (current && user === id) setSession({ status: "in", me });
      } catch (error) {
        if (user !== id) return;
        user = null;
        fail(error);
      }
    }

    connect()
      .then((supabaseAuth) => {
        if (!current) return;
        setConnection(supabaseAuth);
        const { data } = supabaseAuth.onAuthStateChange((event, login) => {
          if (event === "PASSWORD_RECOVERY") {
            setRecovering(true);
            // Links that were requested in the Android app open the home page.
            router.replace("/reset-password");
          }
          if (login) {
            // Supabase asks not to call it again from inside this function, so wait a moment.
            setTimeout(() => void open(login.user.id));
          } else {
            user = null;
            setSession({ status: "out" });
          }
        });
        unsubscribe = () => data.subscription.unsubscribe();
      })
      .catch(fail);

    return () => {
      current = false;
      unsubscribe();
    };
  }, [attempt, router]);

  const setMe = useCallback((me: Me) => setSession({ status: "in", me }), []);
  const finishRecovering = useCallback(() => setRecovering(false), []);
  const retry = useCallback(() => {
    setSession({ status: "loading" });
    setAttempt((number) => number + 1);
  }, []);

  const theme = session.status === "in" ? session.me.preferences.theme : null;
  useEffect(() => {
    if (!theme) return;
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("kothabolo-theme", theme);
  }, [theme]);

  const value = useMemo(
    () => ({ session, auth: connection, googleIsOn, recovering, finishRecovering, setMe, retry }),
    [session, connection, recovering, finishRecovering, setMe, retry],
  );
  return <SessionContext value={value}>{children}</SessionContext>;
}
