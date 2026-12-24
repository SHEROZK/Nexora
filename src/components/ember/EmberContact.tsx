"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { FaWhatsapp } from "react-icons/fa6";
import { emberNav, emberPath, serviceLinks } from "./routes";
import { prefersReducedMotion } from "@/lib/reducedMotion";

/** The footer's site map: home, the main nav, then the pages kept out of the bar. */
const footerLinks = [
  { href: emberPath(), label: "Home" },
  ...emberNav,
  ...serviceLinks,
  { href: emberPath("/e-invoicing"), label: "E-invoicing" },
  { href: emberPath("/privacy"), label: "Privacy" },
];

interface Props {
  email: string;
  mailto: string;
  whatsapp: string;
  available: boolean;
  availability: string;
  location: string;
  timezone: string;
  socials: { id: string; label: string; href: string }[];
  name: string;
}

/** Contact: the address set huge, its letters lifting under the pointer; a magnetic WhatsApp button; a glow that follows the cursor. */
export function EmberContact(props: Props) {
  const root = useRef<HTMLElement>(null);
  const email = useRef<HTMLAnchorElement>(null);
  const magnet = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const section = root.current;
    const word = email.current;
    const btn = magnet.current;
    if (!section || !word || !btn) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (prefersReducedMotion()) return;

    const chars = [...word.querySelectorAll<HTMLElement>(".em-char")];
    const setters = chars.map((c) => ({
      y: gsap.quickTo(c, "y", { duration: 0.5, ease: "power3.out" }),
      color: (v: string) => (c.style.color = v),
    }));
    const glowX = gsap.quickTo(section, "--x", { duration: 0.8, ease: "power3.out" });
    const glowY = gsap.quickTo(section, "--y", { duration: 0.8, ease: "power3.out" });
    const bx = gsap.quickTo(btn, "x", { duration: 0.5, ease: "power3.out" });
    const by = gsap.quickTo(btn, "y", { duration: 0.5, ease: "power3.out" });

    let centres: number[] = [];
    let mid = 0;
    const measure = () => {
      centres = chars.map((c) => {
        const r = c.getBoundingClientRect();
        return r.left + r.width / 2;
      });
      const r = word.getBoundingClientRect();
      mid = r.top + r.height / 2;
    };

    const move = (e: PointerEvent) => {
      const sr = section.getBoundingClientRect();
      glowX(((e.clientX - sr.left) / sr.width) * 100);
      glowY(((e.clientY - sr.top) / sr.height) * 100);

      measure();
      const near = Math.max(0, 1 - Math.abs(e.clientY - mid) / 260);
      centres.forEach((cx, i) => {
        const d = Math.abs(e.clientX - cx);
        const f = Math.max(0, 1 - d / 180) * near;
        setters[i].y(-f * 34);
        setters[i].color(f > 0.55 ? "transparent" : "");
      });

      const br = btn.getBoundingClientRect();
      const dx = e.clientX - (br.left + br.width / 2);
      const dy = e.clientY - (br.top + br.height / 2);
      if (Math.hypot(dx, dy) < 140) {
        bx(dx * 0.35);
        by(dy * 0.35);
      } else {
        bx(0);
        by(0);
      }
    };
    const leave = () => {
      setters.forEach((s) => {
        s.y(0);
        s.color("");
      });
      bx(0);
      by(0);
    };
    section.addEventListener("pointermove", move);
    section.addEventListener("pointerleave", leave);
    return () => {
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <section
      ref={root}
      id="contact"
      className="em-contact"
      aria-labelledby="em-contact-title"
      style={{ "--x": 50, "--y": 60 } as React.CSSProperties}
    >
      <div className="em-wrap">
        <div className="grid gap-10 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <p className="em-label mb-5">( Contact )</p>
            <h2 id="em-contact-title" className="em-display text-[clamp(3rem,8vw,8rem)]">
              Tell me what is <span className="em-key">slowing</span> the business down
            </h2>
          </div>
          <div className="md:col-span-5">
            <p className="max-w-[42ch] text-[1.0625rem] leading-relaxed text-[var(--em-fg-2)]">
              A message on WhatsApp is the quickest way. Say what the business does and where the work piles up, and the
              reply comes from the person who builds it.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a ref={magnet} href={props.whatsapp} target="_blank" rel="noopener noreferrer" className="em-btn em-btn--hot">
                <FaWhatsapp aria-hidden="true" className="size-5" />
                Message on WhatsApp
                <span className="sr-only">(opens WhatsApp)</span>
              </a>
              <Link href="/contact" className="em-btn em-btn--ghost">
                Send a brief <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="em-label mt-7 flex items-center gap-3 !text-[var(--em-fg)]">
              <span className="em-dot" style={props.available ? undefined : { background: "var(--em-muted)", boxShadow: "none" }} aria-hidden="true" />
              {props.availability}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-20 overflow-hidden px-[var(--em-gutter)] md:mt-28">
        <a ref={email} href={props.mailto} className="em-display em-email" aria-label={`Email ${props.email}`}>
          {[...props.email].map((ch, i) => (
            <span key={i} className="em-char" aria-hidden="true">
              {ch}
            </span>
          ))}
        </a>
      </div>

      <footer className="em-footer em-wrap" role="contentinfo">
        <p className="em-label">
          © {props.name} · {props.location} · {props.timezone}
        </p>
        <nav aria-label="Footer">
          <ul className="em-footer__nav">
            {footerLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="em-label hover:!text-[var(--em-accent)]">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ul className="flex flex-wrap gap-x-6">
          {props.socials.map((s) => (
            <li key={s.id}>
              <a href={s.href} target="_blank" rel="noopener noreferrer" className="em-label hover:!text-[var(--em-accent)]">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </footer>
    </section>
  );
}
