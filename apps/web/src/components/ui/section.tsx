/** The big title of a page behind the login. */
export function Title({ children, about }: { children: React.ReactNode; about?: React.ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="text-4xl break-words sm:text-5xl">{children}</h1>
      {about && <p className="mt-2 max-w-2xl text-lg text-muted">{about}</p>}
    </header>
  );
}

export function Card({ className = "", ...props }: React.ComponentProps<"section">) {
  return <section className={`rounded-3xl bg-card p-6 shadow-soft ${className}`} {...props} />;
}

/** One number with its name, for example "3 days". */
export function Stat({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl bg-card p-5 shadow-soft">
      <dt className="text-muted">{name}</dt>
      <dd className="mt-1 text-3xl font-bold">{children}</dd>
    </div>
  );
}
