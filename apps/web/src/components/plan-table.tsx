import { inMinutes, plans } from "@/lib/practice";

/** What each plan includes every day. */
export function PlanTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-md text-left">
        <caption className="mb-2 text-left text-xl font-bold">What you can use each day</caption>
        <thead>
          <tr className="border-b border-line">
            {["Plan", "Live voice", "Messages", "Checks"].map((name) => (
              <th key={name} scope="col" className="py-2 pr-4">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {plans.map(({ id, name, voice_seconds, messages, checks }) => (
            <tr key={id} className="border-b border-line">
              <th scope="row" className="py-3 pr-4 text-lg">
                {name}
              </th>
              <td>{inMinutes(voice_seconds)}</td>
              <td>{messages}</td>
              <td>{checks}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-muted">
        A message is one thing you type or say with push to talk. Checks are for grammar, pronunciation and
        the daily challenge.
      </p>
    </div>
  );
}
