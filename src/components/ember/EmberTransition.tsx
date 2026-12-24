"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { EMBER } from "./routes";
import { prefersReducedMotion } from "@/lib/reducedMotion";
import { coderLeave } from "./coder/bus";

const SLATS = 9;

/**
 * Page changes as a shutter: nine slats swing shut on the way out (each turning on its own axis, one after another),
 * the next page loads behind them, and they swing open again. Internal links inside the Ember preview are taken
 * over here; the panel, files and other sites navigate as usual. Reduced motion gets a plain navigation.
 */
export function EmberTransition() {
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const busy = useRef(false);
  const first = useRef(true);

  // Open on every arrival (the first load included, so the site opens like a shutter).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const slats = el.querySelectorAll<HTMLElement>(".em-shutter__slat");
    const reduced = prefersReducedMotion();
    if (!first.current) window.__lenis?.scrollTo(0, { immediate: true, force: true });
    first.current = false;
    if (reduced) {
      gsap.set(el, { autoAlpha: 0 });
      busy.current = false;
      return;
    }
    gsap.set(el, { autoAlpha: 1 });
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(el, { autoAlpha: 0 });
        busy.current = false;
      },
    });
    tl.fromTo(
      slats,
      { rotateY: 0 },
      { rotateY: 90, duration: 0.9, ease: "power3.inOut", stagger: { each: 0.05, from: "center" } },
      0.1,
    );
    return () => {
      tl.kill();
    };
  }, [pathname]);

  // Close on the way out.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith(EMBER)) return;
      // The panel, the API and files are not pages of the site: let them load as usual.
      if (/^\/(admin|api)(\/|$)/.test(url.pathname) || /\.[a-z0-9]{2,5}$/i.test(url.pathname)) return;
      if (url.pathname === location.pathname) return; // same page: let anchors and hashes work
      if (prefersReducedMotion()) return;
      e.preventDefault();
      if (busy.current) return;
      busy.current = true;
      const el = root.current!;
      const slats = el.querySelectorAll<HTMLElement>(".em-shutter__slat");
      // The pixel coder gets up first, then walks off across the closing slats.
      void coderLeave().then(() => {
        gsap.set(el, { autoAlpha: 1 });
        gsap.fromTo(
          slats,
          { rotateY: -90 },
          {
            rotateY: 0,
            duration: 0.65,
            ease: "power3.inOut",
            stagger: { each: 0.045, from: "edges" },
            onComplete: () => router.push(url.pathname + url.search + url.hash),
          },
        );
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return (
    <div ref={root} className="em-shutter" aria-hidden="true">
      {Array.from({ length: SLATS }, (_, i) => (
        <span key={i} className="em-shutter__slat" />
      ))}
    </div>
  );
}
