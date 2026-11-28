"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * The daylight photograph as a mounted print with depth: a backing board, the print, and a tag floating in front.
 * The whole mount turns toward the pointer and leans back as the page scrolls past.
 */
export function AboutPhoto({ tag }: { tag: string }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const mount = el.querySelector<HTMLElement>(".ab-photo__mount")!;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(mount, { rotateY: -28, rotateX: 10, z: -200, opacity: 0 }, { rotateY: -8, rotateX: 4, z: 0, opacity: 1, duration: 1.8, ease: "expo.out", delay: 0.45 });
        gsap.to(el.querySelector(".ab-photo__lean"), {
          rotateX: 16,
          y: -60,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 20%", end: "bottom top", scrub: true },
        });
        if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const rx = gsap.quickTo(mount, "rotateX", { duration: 0.8, ease: "power3.out" });
        const ry = gsap.quickTo(mount, "rotateY", { duration: 0.8, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 18 - 4);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 12 + 2);
        };
        const leave = () => {
          rx(4);
          ry(-8);
        };
        window.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        return () => {
          window.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className="ab-photo" aria-hidden="true">
      <div className="ab-photo__lean">
        <div className="ab-photo__mount">
          <span className="ab-photo__board" />
          <span className="ab-photo__print">
            <Image src="/ember/founder-portrait.webp" alt="Sheroze Khan, founder and developer of Nexora" fill sizes="(max-width: 1000px) 80vw, 520px" className="object-cover" priority />
          </span>
          <span className="ab-photo__tag em-label">{tag}</span>
        </div>
      </div>
    </div>
  );
}
