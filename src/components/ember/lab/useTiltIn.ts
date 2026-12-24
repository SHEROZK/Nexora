"use client";

import type { RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MOTION_OK } from "@/lib/reducedMotion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Inside `scope`, every [data-tilt-in] element swings up from a backward lean as it scrolls into view, scrubbed so it
 * settles exactly when it reaches the reading line. [data-rise] elements rise once, [data-deal] cards swing in on their
 * left edge. Reduced motion: nothing moves.
 */
export function useTiltIn(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>("[data-tilt-in]").forEach((el) => {
          gsap.fromTo(
            el,
            { rotateX: 24, y: 90, scale: 0.94, opacity: 0.2, transformPerspective: 1400, transformOrigin: "50% 100%" },
            {
              rotateX: 0,
              y: 0,
              scale: 1,
              opacity: 1,
              ease: "power2.out",
              scrollTrigger: { trigger: el, start: "top bottom", end: "top 55%", scrub: 0.6 },
            },
          );
        });
        ScrollTrigger.batch(gsap.utils.toArray<HTMLElement>("[data-rise]"), {
          start: "top 88%",
          once: true,
          onEnter: (els) =>
            gsap.fromTo(
              els,
              { y: 36, opacity: 0, rotateX: -35, transformPerspective: 900, transformOrigin: "50% 0%" },
              { y: 0, opacity: 1, rotateX: 0, duration: 1, ease: "expo.out", stagger: 0.07, overwrite: true },
            ),
        });
        // Index cards are dealt face up: each swings in on its left edge.
        ScrollTrigger.batch(gsap.utils.toArray<HTMLElement>("[data-deal]"), {
          start: "top 90%",
          once: true,
          onEnter: (els) =>
            gsap.fromTo(
              els,
              { rotateY: -70, x: -40, opacity: 0, transformPerspective: 1200, transformOrigin: "0% 50%" },
              { rotateY: 0, x: 0, opacity: 1, duration: 1.1, ease: "expo.out", stagger: 0.09, overwrite: true, clearProps: "transform" },
            ),
        });
      });
      return () => mm.revert();
    },
    { scope },
  );
}
