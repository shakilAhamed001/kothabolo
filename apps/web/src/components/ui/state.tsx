"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { Button } from "./button";

export function Loading({ children = "Loading…" }: { children?: React.ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-3 py-6 text-lg text-muted">
      <LoaderCircle aria-hidden className="size-6 animate-spin motion-reduce:animate-none" /> {children}
    </p>
  );
}

/** Says what went wrong and offers a way forward. */
export function Problem({ children, retry }: { children: React.ReactNode; retry?: () => void }) {
  return (
    <div role="alert" className="flex gap-3 rounded-2xl border border-danger bg-card px-4 py-3">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />
      <div>
        <p>{children}</p>
        {retry && (
          <Button look="soft" className="mt-3" onClick={retry}>
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}

type Result<T> = { data: T | null; error: string; reload: () => void };

/** Shows "loading", a problem, or the loaded data. */
export function Loaded<T>({ result, children }: { result: Result<T>; children: (data: T) => React.ReactNode }) {
  if (result.data !== null) return children(result.data);
  return result.error ? <Problem retry={result.reload}>{result.error}</Problem> : <Loading />;
}
