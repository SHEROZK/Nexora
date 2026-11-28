"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa6";
import { Logo } from "@/components/brand/Logo";
import { emberNav, emberPath } from "./routes";

/** The original Nexora logo on a thin bar of paper glass, so it reads over the 3D stage, the cards and the ink band alike. */
export function EmberNav({ name, whatsapp }: { name: string; whatsapp: string }) {
  const pathname = usePathname();
  return (
    <header className="em-nav">
      <Link href={emberPath()} className="em-nav__logo" aria-label={`${name}, home`}>
        <Logo />
      </Link>
      <nav aria-label="Main" className="em-nav__links hidden items-center gap-8 text-sm font-medium md:flex">
        {emberNav.map((l) => (
          <Link key={l.href} href={l.href} aria-current={pathname.startsWith(l.href) ? "page" : undefined}>
            {l.label}
          </Link>
        ))}
      </nav>
      <a
        href={whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold ring-1 ring-[rgb(26_25_22/0.35)] transition-colors hover:bg-[var(--em-blood)] hover:text-[var(--em-paper)] hover:ring-[var(--em-blood)]"
      >
        <FaWhatsapp aria-hidden="true" className="size-4" />
        WhatsApp
        <span className="sr-only">(opens WhatsApp)</span>
      </a>
    </header>
  );
}
