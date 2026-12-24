"use client";

import { Fragment, useRef } from "react";
import gsap from "gsap";
import "./inner.css";
import { useGSAP } from "@gsap/react";
import { MOTION_OK } from "@/lib/reducedMotion";

gsap.registerPlugin(useGSAP);

interface Props {
  /** The heading, as words. Words listed in `keys` turn oxblood. */
  text: string;
  keys?: string[];
  kicker?: string;
  className?: string;
}

const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * A page title whose words swing up into place, each hinged at its baseline like a card being stood on its edge.
 * Starts as the shutter opens; under reduced motion the words are simply there.
 */
export function KineticTitle({ text, keys = [], kicker, className = "" }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const words = text.split(" ");

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          ".kt-word > span",
          { yPercent: 105, rotateX: -78, opacity: 0 },
          { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.25, ease: "expo.out", stagger: 0.06, delay: 0.35 },
        );
        gsap.fromTo("[data-kt-fade]", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "power3.out", delay: 0.25 });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className={className}>
      {kicker && (
        <p className="em-label mb-6" data-kt-fade>
          {kicker}
        </p>
      )}
      <h1 className="em-display kt-title" aria-label={text} data-kinetic>
        {words.map((w, i) => (
          <Fragment key={i}>
            <span className="kt-word" aria-hidden="true">
              <span className={keys.includes(clean(w)) ? "text-[var(--em-blood)]" : undefined}>{w}</span>
            </span>{" "}
          </Fragment>
        ))}
      </h1>
    </div>
  );
}
