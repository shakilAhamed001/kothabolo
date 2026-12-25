"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, messageOf, type Health, type Setup } from "@/lib/client";
import { api } from "@/lib/session";
import { Button } from "./ui/button";

type State =
  | { step: "loading" }
  | { step: "offline"; message: string }
  // "setup" is null on a live server, where the backend hides these details.
  | { step: "ready"; health: Health; setup: Setup | null };

async function load(): Promise<State> {
  try {
    const health = await api.health();
    const setup = await api.setup().catch((error) => {
      if (error instanceof ApiError && error.code === "not_found") return null;
      throw error;
    });
    return { step: "ready", health, setup };
  } catch (error) {
    return { step: "offline", message: messageOf(error) };
  }
}

const tones = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  muted: "text-muted",
};

const results: Record<Setup["items"][number]["status"], { state: string; tone: keyof typeof tones }> = {
  working: { state: "Working", tone: "success" },
  keys_missing: { state: "Keys missing", tone: "warning" },
  tables_missing: { state: "Tables missing", tone: "warning" },
  problem: { state: "Not working", tone: "danger" },
};

function Row(props: {
  name: string;
  state: string;
  tone: keyof typeof tones;
  children?: React.ReactNode;
}) {
  return (
    <li className="py-4">
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-semibold">{props.name}</span>
        <span className={`shrink-0 font-semibold ${tones[props.tone]}`}>{props.state}</span>
      </div>
      {props.children && <div className="mt-1 text-muted">{props.children}</div>}
    </li>
  );
}

export function SetupStatus() {
  const [state, setState] = useState<State>({ step: "loading" });

  useEffect(() => {
    let current = true;
    load().then((next) => {
      if (current) setState(next);
    });
    return () => {
      current = false;
    };
  }, []);

  const checkAgain = useCallback(async () => {
    setState({ step: "loading" });
    setState(await load());
  }, []);

  const loading = state.step === "loading";

  return (
    <section
      aria-labelledby="setup-title"
      className="rounded-3xl bg-card p-6 shadow-soft sm:p-8"
    >
      <h1 id="setup-title" className="text-xl font-bold">
        Setup status
      </h1>
      <ul aria-live="polite" aria-busy={loading} className="mt-2 divide-y divide-line">
        <Row name="Website" state="Running" tone="success" />
        {state.step === "loading" && <Row name="Backend" state="Checking…" tone="muted" />}
        {state.step === "offline" && (
          <Row name="Backend" state="Not connected" tone="danger">
            {state.message} Run <code className="text-ink">npm run dev</code> in the main KothaBolo
            folder, then check again.
          </Row>
        )}
        {state.step === "ready" && (
          <>
            <Row name="Backend" state="Connected" tone="success">
              Version {state.health.version}
            </Row>
            {state.setup?.items.map(({ id, name, status, message, missing }) => (
              <Row key={id} name={name} {...results[status]}>
                {status === "keys_missing" ? (
                  <>
                    Close KothaBolo, then open the start file again. It asks for:
                    {missing.map((key) => (
                      <code key={key} className="block text-sm text-ink">
                        {key}
                      </code>
                    ))}
                  </>
                ) : (
                  message
                )}
                {status === "tables_missing" && " Follow the step “Create the tables” in README.md."}
              </Row>
            ))}
          </>
        )}
      </ul>
      <Button onClick={checkAgain} disabled={loading} className="mt-4 w-full">
        Check again
      </Button>
    </section>
  );
}
