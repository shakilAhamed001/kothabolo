import Link from "next/link";
import { PublicHeader } from "@/components/public-header";

const links = [
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <footer className="mt-20 border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-6 text-muted">
          <p>KothaBolo. Speak English. Build Confidence.</p>
          <nav aria-label="Footer" className="-mx-3 flex flex-wrap">
            {links.map(({ href, label }) => (
              <Link key={href} href={href} className="flex min-h-11 items-center px-3 hover:text-primary">
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
