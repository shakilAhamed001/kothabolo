"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, getHealth, getSetup, type Health, type Setup } from "@/lib/api";

type State =
  | { step: "loading" }
  | { step: "offline"; message: string }
  // "setup" is null on a live server, where the backend hides these details.
  | { step: "ready"; health: Health; setup: Setup | null };

async function load(): Promise<State> {
  try {
    const health = await getHealth();
    const setup = await getSetup().catch((error) => {
      if (error instanceof ApiError && error.code === "not_found") return null;
      throw error;
    });
    return { step: "ready", health, setup };
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "Something went wrong.";
    return { step: "offline", message };
  }
}

const tones = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  muted: "text-muted",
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
      className="rounded-3xl bg-card p-6 shadow-xl shadow-primary/10 sm:p-8"
    >
      <h2 id="setup-title" className="text-xl font-bold">
        Setup status
      </h2>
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
            {state.setup?.items.map((item) =>
              item.keys_added ? (
                <Row key={item.id} name={item.name} state="Keys added" tone="success">
                  Not tested yet. We connect it in Phase {item.needed_in_phase}.
                </Row>
              ) : (
                <Row key={item.id} name={item.name} state="Keys missing" tone="warning">
                  Needed in Phase {item.needed_in_phase}. Then add these to{" "}
                  <code className="text-ink">backend/.env</code> and restart KothaBolo:
                  {item.missing.map((name) => (
                    <code key={name} className="block text-sm text-ink">
                      {name}
                    </code>
                  ))}
                </Row>
              ),
            )}
          </>
        )}
      </ul>
      <button
        type="button"
        onClick={checkAgain}
        disabled={loading}
        className="mt-4 min-h-12 w-full rounded-2xl bg-primary px-5 font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-secondary disabled:opacity-60"
      >
        Check again
      </button>
    </section>
  );
}
