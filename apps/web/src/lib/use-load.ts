"use client";

import { useCallback, useEffect, useState } from "react";
import { messageOf } from "./client";

/**
 * Loads something when the page opens, and again when the student comes back to it.
 * Give it a function that stays the same between renders.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    load()
      .then((result) => {
        if (!current) return;
        setData(result);
        setError("");
      })
      .catch((problem) => {
        if (current) setError(messageOf(problem));
      });
    return () => {
      current = false;
    };
  }, [load, attempt]);

  const reload = useCallback(() => {
    setError("");
    setAttempt((number) => number + 1);
  }, []);

  return { data, setData, error, reload };
}

/** Runs something that a button starts, and remembers whether it is busy or went wrong. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(async (job: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await job();
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, setError, run };
}
