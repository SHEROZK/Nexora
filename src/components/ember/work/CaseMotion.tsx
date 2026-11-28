"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

/**
 * Motion for a case study, kept out of the server-rendered markup:
 *  - the title's letters stand up out of the baseline,
 *  - the main screen arrives tilted back in 3D and lies flat as it reaches the eye,
 *  - the other screens wait as a stacked deck and fan out across the page while it is pinned,
 *  - block headings rise line by line and list rows follow.
 * Reduced motion gets the finished page with nothing moving.
 */
export function CaseMotion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          el.querySelectorAll("[data-ec-char]"),
          { yPercent: 115, rotateX: -70 },
          { yPercent: 0, rotateX: 0, duration: 1.25, ease: "expo.out", stagger: 0.028, delay: 0.3 },
        );
        gsap.fromTo(
          el.querySelectorAll("[data-ec-fade]"),
          { y: 22, opacity: 0 },
          { y: 0, opacity: 1, duration: 1, ease: "expo.out", stagger: 0.08, delay: 0.65 },
        );

        // The main screen: tilted back like a print on a table, flat by the time it is in the middle of the view.
        const frame = el.querySelector<HTMLElement>(".ec-frame");
        if (frame) {
          gsap.fromTo(
            frame,
            { rotateX: 30, rotateZ: -3, scale: 0.86, y: 30 },
            {
              rotateX: 0,
              rotateZ: 0,
              scale: 1,
              y: 0,
              ease: "none",
              scrollTrigger: { trigger: ".ec-frame-stage", start: "top 92%", end: "top 12%", scrub: 0.6 },
            },
          );
        }

        el.querySelectorAll<HTMLElement>("[data-ec-split]").forEach((heading) => {
          SplitText.create(heading, {
            type: "lines",
            mask: "lines",
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.lines, {
                yPercent: 105,
                duration: 1.1,
                ease: "expo.out",
                stagger: 0.08,
                scrollTrigger: { trigger: heading, start: "top 88%", once: true },
              }),
          });
        });

        ScrollTrigger.batch(el.querySelectorAll("[data-ec-item]"), {
          start: "top 92%",
          once: true,
          onEnter: (batch) => gsap.fromTo(batch, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.06 }),
        });
      });

      // The deck fans out on wide screens only; a phone gets the screens one under another.
      mm.add("(prefers-reduced-motion: no-preference) and (min-width: 900px)", () => {
        const deck = el.querySelector<HTMLElement>(".ec-deck");
        const cards = deck ? gsap.utils.toArray<HTMLElement>(".ec-deck__card", deck) : [];
        if (!deck || cards.length < 2) return;
        deck.classList.add("is-fanning");
        const mid = (cards.length - 1) / 2;
        const spread = Math.min(34, 78 / cards.length);

        cards.forEach((card, i) =>
          gsap.set(card, { rotateZ: (i - mid) * 3.5, x: 0, y: (cards.length - 1 - i) * -10, z: -i * 50, zIndex: cards.length - i }),
        );
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: deck, start: "center center", end: "+=110%", pin: true, scrub: 0.8, invalidateOnRefresh: true },
        });
        cards.forEach((card, i) => {
          const off = i - mid;
          tl.to(
            card,
            {
              x: () => (off * spread * window.innerWidth) / 100,
              y: Math.abs(off) * 26,
              z: -Math.abs(off) * 140,
              rotateY: off * -16,
              rotateZ: off * 2,
              duration: 1,
            },
            0,
          );
        });
        tl.to({}, { duration: 0.25 });

        return () => {
          deck.classList.remove("is-fanning");
          gsap.set(cards, { clearProps: "transform,zIndex" });
        };
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}
