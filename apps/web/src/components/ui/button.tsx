import Link from "next/link";
import type { ComponentProps } from "react";

const styles = {
  primary: "bg-primary text-white hover:bg-primary-dark",
  soft: "bg-primary-soft text-primary-dark hover:bg-blue-100",
  plain: "text-ink hover:bg-primary-soft",
};

type Look = { look?: keyof typeof styles };

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-semibold transition-colors disabled:cursor-not-allowed disabled:bg-line disabled:text-muted";

export function Button({ look = "primary", className = "", ...props }: ComponentProps<"button"> & Look) {
  return <button type="button" className={`${base} ${styles[look]} ${className}`} {...props} />;
}

export function ButtonLink({ look = "primary", className = "", ...props }: ComponentProps<typeof Link> & Look) {
  return <Link className={`${base} ${styles[look]} ${className}`} {...props} />;
}
