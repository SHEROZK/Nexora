"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/reducedMotion";
import { DRUM_EVENT } from "../coder/bus";

/**
 * The lab's names on a turning drum: a CSS 3D cylinder of title faces that rolls slowly on its own and
 * faster while the page scrolls. The front face is the one at the reading line. Decorative: the same names
 * are listed in text on the page.
 */
export function LabDrum({ names }: { names: string[] }) {
  const drum = useRef<HTMLDivElement>(null);
  // Two laps of the names, so the cylinder reads as full.
  const faces = [...names, ...names];
  const step = 360 / faces.length;

  useEffect(() => {
    const el = drum.current;
    if (!el) return;
    if (prefersReducedMotion()) return;
    let angle = 0;
    let boost = 0;
    // Extra spin while the pixel coder runs on top of the drum.
    let run = 0;
    const onRun = (e: Event) => {
      run = (e as CustomEvent<number>).detail;
    };
    window.addEventListener(DRUM_EVENT, onRun);
    const tick = (_t: number, dt: number) => {
      const v = window.__lenis?.velocity ?? 0;
      boost += (v * 0.6 - boost) * 0.08;
      angle -= (dt / 1000) * (9 + run) + boost * 0.12;
      el.style.setProperty("--spin", `${angle}deg`);
    };
    let on = false;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !on) gsap.ticker.add(tick);
      if (!entry.isIntersecting && on) gsap.ticker.remove(tick);
      on = entry.isIntersecting;
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.removeEventListener(DRUM_EVENT, onRun);
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <div className="lab-drum" aria-hidden="true" data-coder-anchor="" style={{ "--n": faces.length } as React.CSSProperties}>
      <div ref={drum} className="lab-drum__cyl">
        {faces.map((name, i) => (
          <span key={i} className="lab-drum__face" style={{ "--a": `${i * step}deg` } as React.CSSProperties}>
            <span className="lab-drum__num">{String((i % names.length) + 1).padStart(2, "0")}</span>
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
