"use client";

import { ChartNoAxesColumn, House, MessagesSquare, Mic, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// The same five places, in the same order, as the Android app's bottom navigation.
const places = [
  { href: "/dashboard", label: "Home", Icon: House },
  { href: "/practice", label: "Practice", Icon: Mic },
  { href: "/topics", label: "Topics", Icon: MessagesSquare },
  { href: "/progress", label: "Progress", Icon: ChartNoAxesColumn },
  { href: "/profile", label: "Profile", Icon: UserRound },
];

export function StudentNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Student"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:static md:gap-1 md:border-0 md:bg-transparent md:pb-0"
    >
      {places.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-sm font-semibold text-muted hover:text-primary aria-[current=page]:text-primary md:min-h-12 md:flex-row md:gap-2 md:rounded-2xl md:px-4 md:text-base md:aria-[current=page]:bg-primary-soft md:aria-[current=page]:text-primary-dark"
        >
          <Icon aria-hidden className="size-6 md:size-5" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
