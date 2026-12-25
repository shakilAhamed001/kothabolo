"use client";

import { ChartNoAxesColumn, House, MessagesSquare, Mic, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// The same five places, in the same order, as the Android app's bottom navigation.
// "also" lists the pages that belong to a place.
const places = [
  { href: "/dashboard", label: "Home", Icon: House, also: [] },
  {
    href: "/practice",
    label: "Practice",
    Icon: Mic,
    also: ["/challenge", "/grammar", "/vocabulary", "/pronunciation"],
  },
  { href: "/topics", label: "Topics", Icon: MessagesSquare, also: ["/tutor"] },
  { href: "/progress", label: "Progress", Icon: ChartNoAxesColumn, also: ["/history"] },
  { href: "/profile", label: "Profile", Icon: UserRound, also: ["/settings", "/subscription"] },
];

export function StudentNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Student"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:static md:gap-1 md:border-0 md:bg-transparent md:pb-0"
    >
      {places.map(({ href, label, Icon, also }) => (
        <Link
          key={href}
          href={href}
          aria-current={[href, ...also].some((start) => pathname.startsWith(start)) ? "page" : undefined}
          className="flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-sm font-semibold text-muted hover:text-link aria-[current=page]:text-link md:min-h-12 md:flex-row md:gap-2 md:rounded-2xl md:px-4 md:text-base md:aria-[current=page]:bg-primary-soft md:aria-[current=page]:text-primary-dark"
        >
          <Icon aria-hidden className="size-6 md:size-5" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
