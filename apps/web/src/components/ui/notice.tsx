import { Info } from "lucide-react";

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-secondary-soft px-4 py-3">
      <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-secondary" />
      <div>{children}</div>
    </div>
  );
}
