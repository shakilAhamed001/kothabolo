import { useId, type ComponentProps } from "react";

export const inputStyle =
  "min-h-13 w-full rounded-2xl border border-slate-400 bg-card px-4 text-ink placeholder:text-muted focus:border-primary disabled:cursor-not-allowed disabled:bg-slate-100";

type Props = ComponentProps<"input"> & { label: string; hint?: string };

export function Field({ label, hint, ...props }: Props) {
  // Next.js keeps recently visited pages in the background, so a fixed id could appear twice.
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <input id={id} className={inputStyle} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-base text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
