"use client";

import { useState } from "react";

export type Bar = { label: string; value: number; detail: string };
type Props = { title: string; bars: Bar[]; goal?: { value: number; label: string }; unit: string };

const HEIGHT = 160;

/** Rounds up to a tidy number, so the axis reads 5, 10, 20 and not 17.3. */
function tidy(value: number) {
  const size = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].map((step) => step * size).find((step) => step >= value)!;
}

/** One series of bars. Point at a bar, or move with the arrow keys, to read it. */
export function BarChart({ title, bars, goal, unit }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const top = tidy(Math.max(goal?.value ?? 0, ...bars.map(({ value }) => value), 1));
  const shown = active === null ? null : bars[active];
  const every = Math.ceil(bars.length / 6);

  return (
    <figure>
      <figcaption className="text-xl font-bold">{title}</figcaption>
      <p aria-live="polite" className="h-7 text-muted">
        {shown ? `${shown.label}: ${shown.detail}` : `Highest line: ${top} ${unit}`}
      </p>
      <div
        role="group"
        tabIndex={0}
        aria-label={`${title}. Use the left and right arrow keys to read each bar.`}
        onKeyDown={({ key }) => {
          const step = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0;
          if (step) {
            setActive((now) => Math.min(bars.length - 1, Math.max(0, now === null ? bars.length - 1 : now + step)));
          }
        }}
        onBlur={() => setActive(null)}
        onMouseLeave={() => setActive(null)}
        className="relative mt-3 flex border-y border-line"
        style={{ height: HEIGHT }}
      >
        {goal && (
          <div
            className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-secondary"
            style={{ bottom: `${(goal.value / top) * 100}%` }}
          >
            <span className="absolute right-0 bottom-0.5 bg-card px-1 text-sm">{goal.label}</span>
          </div>
        )}
        {bars.map(({ label, value }, index) => (
          <div
            key={label}
            onPointerEnter={() => setActive(index)}
            onPointerDown={() => setActive(index)}
            className={`flex h-full flex-1 items-end justify-center px-px ${active === index ? "bg-primary-soft" : ""}`}
          >
            <div
              className="w-full max-w-6 rounded-t bg-primary"
              style={{ height: `${(value / top) * 100}%`, minHeight: value > 0 ? 3 : 0 }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-1 flex text-sm text-muted">
        {bars.map(({ label }, index) => (
          <span key={label} className="w-0 flex-1 text-center whitespace-nowrap">
            <span className="inline-block -translate-x-1/2 pl-[100%]">
              {index % every === Math.floor(every / 2) ? label : ""}
            </span>
          </span>
        ))}
      </div>
      <details className="mt-2">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-link">
          Show as a table
        </summary>
        <table className="w-full text-left">
          <tbody>
            {bars.map(({ label, detail }) => (
              <tr key={label} className="border-t border-line">
                <th scope="row" className="py-1.5 font-normal">
                  {label}
                </th>
                <td className="text-right">{detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
