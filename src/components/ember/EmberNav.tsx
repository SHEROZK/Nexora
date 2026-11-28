"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa6";
import { Logo } from "@/components/brand/Logo";
import { emberNav, emberPath } from "./routes";

/**
 * The original Nexora logo on a thin bar of paper glass. On wide screens the sections sit in the bar; on a phone
 * they open from a menu button as a full-screen ink panel, the links lifting in one after another.
 */
export function EmberNav({ name, whatsapp, email }: { name: string; whatsapp: string; email?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // While open: the page stops scrolling, Escape closes, focus moves into the panel and back out after.
  useEffect(() => {
    if (!open) return;
    window.__lenis?.stop();
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const first = panel.current?.querySelector<HTMLElement>("a");
    first?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const trigger = button.current;
    return () => {
      window.__lenis?.start();
      html.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      trigger?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      <header className={open ? "em-nav is-open" : "em-nav"}>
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
        <div className="flex items-center gap-2">
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="em-nav__wa">
            <FaWhatsapp aria-hidden="true" className="size-4" />
            <span className="em-nav__wa-label">WhatsApp</span>
            <span className="sr-only">(opens WhatsApp)</span>
          </a>
          <button
            ref={button}
            type="button"
            className="em-nav__menu md:hidden"
            aria-expanded={open}
            aria-controls="em-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? "Close the menu" : "Open the menu"}</span>
            <span className="em-nav__bars" aria-hidden="true">
              <i />
              <i />
            </span>
          </button>
        </div>
      </header>

      <div
        ref={panel}
        id="em-menu"
        className={open ? "em-menu is-open" : "em-menu"}
        aria-hidden={!open}
        inert={!open}
        // Following any link in the panel closes it.
        onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
      >
        <nav aria-label="Main" className="em-menu__links">
          <Link href={emberPath()} style={{ "--i": 0 } as React.CSSProperties}>
            <span className="em-label">00</span>Home
          </Link>
          {emberNav.map((l, i) => (
            <Link key={l.href} href={l.href} aria-current={pathname.startsWith(l.href) ? "page" : undefined} style={{ "--i": i + 1 } as React.CSSProperties}>
              <span className="em-label">{String(i + 1).padStart(2, "0")}</span>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="em-menu__foot" style={{ "--i": emberNav.length + 1 } as React.CSSProperties}>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="em-btn em-btn--hot">
            <FaWhatsapp aria-hidden="true" className="size-5" />
            Message on WhatsApp
          </a>
          {email && (
            <a href={`mailto:${email}`} className="em-menu__mail">
              {email}
            </a>
          )}
        </div>
      </div>
    </>
  );
}
