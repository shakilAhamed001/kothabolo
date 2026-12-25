/** A correction, shown the way a teacher marks a page: the mistake crossed out, then the fix. */
export function Fix({ wrong, right }: { wrong: string; right: string }) {
  return (
    <>
      <del className="text-danger decoration-2">
        <span className="sr-only">Mistake: </span>
        {wrong}
      </del>{" "}
      <ins className="font-bold text-secondary no-underline">
        <span className="sr-only">Correction: </span>
        {right}
      </ins>
    </>
  );
}
