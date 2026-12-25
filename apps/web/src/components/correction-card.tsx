import type { Correction } from "@/lib/client";
import { mistakes } from "@/lib/practice";
import { Fix } from "./fix";

/** One mistake, why it is a mistake, and how to say it better. */
export function CorrectionCard({ correction }: { correction: Correction }) {
  const { original, corrected, explanation, rule, natural_version, examples, category } = correction;
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <p className="text-lg">
        <Fix wrong={original} right={corrected} />
      </p>
      <p className="mt-2">{explanation}</p>
      <details className="mt-1">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-link">
          Rule and examples
        </summary>
        <p className="font-semibold">{mistakes[category]}</p>
        <p>{rule}</p>
        {natural_version && natural_version !== corrected && (
          <p className="mt-2">
            <span className="font-semibold">More natural: </span>
            {natural_version}
          </p>
        )}
        <ul className="mt-2 list-disc pl-5">
          {examples.map((example) => (
            <li key={example}>{example}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}
