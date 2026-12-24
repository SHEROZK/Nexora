"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { LogoMark } from "@/components/brand/Logo";
import { EmberMark3D } from "./EmberMark3D";
import { MOTION_OK } from "@/lib/reducedMotion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface Props {
  lines: [string, string];
  kicker: string;
  caption: string;
  location: string;
}

/** The Nexora mark built in 3D beside the title; the title rises letter by letter and drifts away as the mark comes apart on scroll. */
export function EmberHero({ lines, kicker, caption, location }: Props) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        // Entrance: letters rise out of their lines, then the supporting copy.
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.from(".em-char", { yPercent: 110, rotate: 6, duration: 1.4, stagger: 0.035, clearProps: "transform" }, 0.35)
          .from("[data-hero-fade]", { y: 24, opacity: 0, duration: 1.1, stagger: 0.1 }, 1);

        // Leaving: the title drifts up and fades while the mark comes apart behind it.
        gsap.to(".em-hero__content", {
          yPercent: -16,
          opacity: 0,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true },
        });
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="top"
      className="em-hero"
      aria-labelledby="em-hero-title"
    >
      <div className="em-hero__light" aria-hidden="true" />
      <div className="em-hero__fallback" aria-hidden="true">
        <LogoMark className="h-full" />
      </div>
      <EmberMark3D trigger={root} />

      <div className="em-hero__content em-wrap" data-coder-stage="desk">
        <p className="em-label mb-6 flex items-center gap-3" data-hero-fade>
          <span className="inline-block h-px w-10 bg-[var(--em-accent)]" aria-hidden="true" />
          {kicker}
        </p>
        <h1 id="em-hero-title" className="em-display em-hero__title" aria-label={lines.join(" ")}>
          {lines.map((line, l) => (
            <span key={line} className="em-line" aria-hidden="true">
              {[...line].map((ch, i, all) => (
                <span
                  key={i}
                  className="em-char"
                  // The pixel coder's desk stands on the last letter of the title.
                  {...(l === lines.length - 1 && i === all.length - 1 ? { "data-coder-anchor": "", "data-coder-at": "top" } : {})}
                >
                  {ch === " " ? " " : ch}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <div className="em-hero__foot">
          <p className="max-w-[46ch] text-[1.0625rem] leading-relaxed text-[var(--em-fg-2)]" data-hero-fade>
            {caption}
          </p>
          <div className="flex items-center gap-8" data-hero-fade>
            <p className="em-label hidden sm:block">{location}</p>
            <a href="#work" className="em-scrollcue em-label text-[var(--em-fg)]">
              <span aria-hidden="true" />
              Scroll to the work
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
