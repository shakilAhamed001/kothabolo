type Props = { label: string; value: number; max: number };

/** How much of a goal or a limit is reached. */
export function Meter({ label, value, max }: Props) {
  const part = Math.min(1, value / max);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      className="h-2.5 rounded-full bg-line"
    >
      <div className="h-full rounded-full bg-primary" style={{ width: `${part * 100}%` }} />
    </div>
  );
}
