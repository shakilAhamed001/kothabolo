import type { Ref } from "react";

const heights = [0.4, 0.7, 1, 0.8, 0.55, 0.9, 0.45];

/** Moves with the student's voice. Set the CSS variable --level (0 to 1) on it. */
export function Waveform({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} aria-hidden className="flex h-8 items-center gap-1">
      {heights.map((height, index) => (
        <span
          key={index}
          className="w-1.5 rounded-full bg-secondary"
          style={{ height: `calc(6px + var(--level, 0) * ${height * 26}px)` }}
        />
      ))}
    </div>
  );
}
