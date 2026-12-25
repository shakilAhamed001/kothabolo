import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { messageOf } from './client';

/**
 * Loads something when a screen opens, and again when the student comes back to it.
 * Give it a function that stays the same between renders.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const thisTime = ++latest.current;
    setError('');
    try {
      const result = await load();
      if (thisTime === latest.current) setData(result);
    } catch (problem) {
      if (thisTime === latest.current) setError(messageOf(problem));
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void reload();
      return () => {
        latest.current += 1; // An answer that arrives after the screen closed is ignored.
      };
    }, [reload])
  );

  return { data, setData, error, reload };
}

/** Runs something that a button starts, and remembers whether it is busy or went wrong. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = useCallback(async (job: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await job();
    } catch (problem) {
      setError(messageOf(problem));
    }
    setBusy(false);
  }, []);
  return { busy, error, run };
}
