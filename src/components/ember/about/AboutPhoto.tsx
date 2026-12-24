"use client";

import { useRef } from "react";
import { EmberAvatar3D } from "../EmberAvatar3D";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MOTION_OK } from "@/lib/reducedMotion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * The founder's block character on a mount with depth: a backing board, the print, and a tag floating in front.
 * The mount swings in and leans back as the page scrolls past; the character itself follows the pointer.
 */
export function AboutPhoto({ tag }: { tag: string }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const mount = el.querySelector<HTMLElement>(".ab-photo__mount")!;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(mount, { rotateY: -28, rotateX: 10, z: -200, opacity: 0 }, { rotateY: -8, rotateX: 4, z: 0, opacity: 1, duration: 1.8, ease: "expo.out", delay: 0.45 });
        gsap.to(el.querySelector(".ab-photo__lean"), {
          rotateX: 16,
          y: -60,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 20%", end: "bottom top", scrub: true },
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className="ab-photo" data-coder-anchor="">
      <div className="ab-photo__lean">
        <div className="ab-photo__mount">
          <span className="ab-photo__board" />
          <span className="ab-photo__print">
            <EmberAvatar3D label="Sheroze Khan, founder and developer of Nexora, as a hacker built from blocks" />
          </span>
          <span className="ab-photo__tag em-label" aria-hidden="true">{tag}</span>
        </div>
      </div>
    </div>
  );
}
