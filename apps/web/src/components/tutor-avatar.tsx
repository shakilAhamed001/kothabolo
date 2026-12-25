import type { Ref } from "react";

// Five sound bars in a curve: a smile when quiet, a waveform when speaking.
const mouth = [
  { x: 32, y: 47, height: 10 },
  { x: 41, y: 53, height: 14 },
  { x: 50, y: 55, height: 18 },
  { x: 59, y: 53, height: 14 },
  { x: 68, y: 47, height: 10 },
];

/** The tutor. Set the CSS variable --level (0 to 1) on the element to make it speak. */
export function TutorAvatar({ className, ref }: { className?: string; ref?: Ref<SVGSVGElement> }) {
  return (
    <svg ref={ref} viewBox="0 0 100 92" className={className} role="img" aria-label="KothaBolo tutor">
      <path
        d="M24 6h52a18 18 0 0 1 18 18v32a18 18 0 0 1-18 18H50L32 90V74h-8A18 18 0 0 1 6 56V24A18 18 0 0 1 24 6z"
        fill="var(--color-primary)"
      />
      <g fill="#fff">
        <rect className="tutor-eye" x="32" y="19" width="7" height="13" rx="3.5" />
        <rect className="tutor-eye" x="61" y="19" width="7" height="13" rx="3.5" />
        {mouth.map(({ x, y, height }) => (
          <rect key={x} className="tutor-bar" x={x - 3} y={y - height / 2} width="6" height={height} rx="3" />
        ))}
      </g>
    </svg>
  );
}
