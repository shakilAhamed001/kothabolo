/** The shared layout of the reading pages: about, privacy, terms and contact. */
export function Article({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl px-5 pt-8 md:pt-14 [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_h2]:mt-10 [&_h2]:mb-2 [&_h2]:text-2xl [&_li]:mt-2 [&_p]:mt-4 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      <h1 className="text-4xl sm:text-5xl">{title}</h1>
      {children}
    </article>
  );
}
