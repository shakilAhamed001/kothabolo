"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "./logo";
import { ButtonLink } from "./ui/button";

const links = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="mx-auto w-full max-w-6xl px-5 py-3">
      <div className="flex items-center justify-between gap-6">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map(({ href, label }) => (
            <ButtonLink key={href} href={href} look="plain">
              {label}
            </ButtonLink>
          ))}
        </nav>
        <div className="hidden gap-2 md:flex">
          <ButtonLink href="/login" look="plain">
            Log in
          </ButtonLink>
          <ButtonLink href="/topics">Choose a topic</ButtonLink>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="phone-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
          className="grid size-12 place-items-center rounded-2xl hover:bg-primary-soft md:hidden"
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      {open && (
        <nav id="phone-menu" aria-label="Main" className="mt-2 rounded-3xl bg-card p-3 shadow-soft md:hidden">
          {[...links, { href: "/login", label: "Log in" }].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={close}
              className="flex min-h-12 items-center rounded-2xl px-4 font-semibold hover:bg-primary-soft"
            >
              {label}
            </Link>
          ))}
          <ButtonLink href="/topics" onClick={close} className="mt-2 w-full">
            Choose a topic
          </ButtonLink>
        </nav>
      )}
    </header>
  );
}
