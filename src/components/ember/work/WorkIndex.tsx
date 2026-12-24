"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MOTION_OK, prefersReducedMotion } from "@/lib/reducedMotion";

gsap.registerPlugin(Flip, ScrollTrigger, useGSAP);

export interface WorkCard {
  slug: string;
  href: string;
  title: string;
  category: string;
  summary: string;
  year: string;
  group: string;
  status: { kind: string; label: string };
  image: { src: string; alt: string } | null;
}

interface Props {
  title: string;
  intro: string;
  cards: WorkCard[];
  groups: { id: string; label: string; count: number }[];
}

const TONES = ["ink", "blood", "paper"] as const;
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The work index in 3D: each card arrives lying back on the page and stands up as it scrolls in. The group filter reshuffles the cards in 3D (leaving cards turn away, arriving ones turn in), and a
 * card under the pointer lifts towards the viewer and leans after it.
 */
export function WorkIndex({ title, intro, cards, groups }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const lockedHeight = useRef(0);
  const [filter, setFilter] = useState("all");

  useGSAP(
    () => {
      const el = root.current!;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        // The title stands up letter by letter, then leans back into depth as the page scrolls on.
        const chars = el.querySelectorAll(".ew-char");
        gsap.fromTo(
          chars,
          { yPercent: 110, rotateX: -80 },
          { yPercent: 0, rotateX: 0, duration: 1.3, ease: "expo.out", stagger: 0.05, delay: 0.35 },
        );
        gsap.fromTo(
          "[data-ew-fade]",
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 1, ease: "expo.out", stagger: 0.08, delay: 0.7 },
        );
        // The word as a whole, so the scroll never fights the letters' entrance.
        gsap.to(".ew-title .ew-mask", {
          rotateX: 42,
          z: -140,
          opacity: 0.2,
          transformOrigin: "50% 100%",
          ease: "none",
          scrollTrigger: { trigger: ".ew-head", start: "top top", end: "bottom top", scrub: true },
        });

        // Each card stands up out of the page as it arrives, hinged at its foot.
        gsap.utils.toArray<HTMLElement>(".ew-tilt", el).forEach((tilt) => {
          gsap.fromTo(
            tilt,
            { rotateX: 52, y: 70, opacity: 0.35, transformPerspective: 1300, transformOrigin: "50% 100%" },
            {
              rotateX: 0,
              y: 0,
              opacity: 1,
              ease: "none",
              scrollTrigger: { trigger: tilt.parentElement, start: "top bottom", end: "top 62%", scrub: 0.6 },
            },
          );
        });
      });

      // Pointer lean on mouse devices.
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => mm.revert();
      if (prefersReducedMotion()) return () => mm.revert();
      const move = (e: PointerEvent) => {
        const card = (e.target as HTMLElement).closest<HTMLElement>(".ew-card");
        if (!card) return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
        card.style.setProperty("--rx", `${(-y * 8).toFixed(2)}deg`);
      };
      const out = (e: PointerEvent) => {
        const card = (e.target as HTMLElement).closest<HTMLElement>(".ew-card");
        if (!card || card.contains(e.relatedTarget as Node)) return;
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerout", out);
      return () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerout", out);
        mm.revert();
      };
    },
    { scope: root },
  );

  // After the filter changes, animate from the positions recorded just before it.
  useLayoutEffect(() => {
    const state = flipState.current;
    if (!state) return;
    flipState.current = null;
    const reduced = prefersReducedMotion();
    if (reduced) return;
    // Hold the grid's old height while the cards are lifted out of the flow, so the page below does not jump.
    const grid = root.current!.querySelector<HTMLElement>(".ew-grid")!;
    grid.style.minHeight = `${lockedHeight.current}px`;
    const flip = Flip.from(state, {
      targets: root.current!.querySelectorAll(".ew-cell"),
      duration: 0.8,
      ease: "power3.inOut",
      absolute: true,
      stagger: 0.03,
      onEnter: (els) =>
        gsap.fromTo(
          els,
          { opacity: 0, rotateY: -75, scale: 0.85 },
          { opacity: 1, rotateY: 0, scale: 1, duration: 0.8, ease: "expo.out", stagger: 0.04 },
        ),
      onLeave: (els) => gsap.to(els, { opacity: 0, rotateY: 75, scale: 0.85, duration: 0.45, ease: "power2.in" }),
      onComplete: () => {
        grid.style.minHeight = "";
        ScrollTrigger.refresh();
      },
    });
    return () => {
      flip.kill();
      grid.style.minHeight = "";
    };
  }, [filter]);

  const choose = (id: string) => {
    if (id === filter) return;
    const grid = root.current!.querySelector<HTMLElement>(".ew-grid")!;
    lockedHeight.current = grid.offsetHeight;
    flipState.current = Flip.getState(root.current!.querySelectorAll(".ew-cell"));
    setFilter(id);
  };

  const shown = cards.filter((c) => filter === "all" || c.group === filter).length;

  return (
    <div ref={root}>
      <header className="ew-head em-wrap" data-coder-stage="desk">
        <p className="em-label mb-6" data-ew-fade>
          ( Index · {pad(cards.length)} projects )
        </p>
        <h1 className="ew-title text-[clamp(5rem,22vw,22rem)]" aria-label={title}>
          <span className="ew-mask" aria-hidden="true">
            {[...title].map((ch, i, all) => (
              <span
                key={i}
                className="ew-char"
                {...(i === all.length - 1 ? { "data-coder-anchor": "", "data-coder-at": "beside" } : {})}
              >
                {ch}
              </span>
            ))}
          </span>
        </h1>
        <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-end">
          <p className="max-w-[46ch] text-[1.125rem] leading-relaxed text-[var(--em-fg-2)] md:col-span-6" data-ew-fade>
            {intro}
          </p>
          <div className="md:col-span-6 md:justify-self-end" data-ew-fade>
            <div className="ew-filter" role="group" aria-label="Filter projects by kind">
              {groups.map((g) => (
                <button key={g.id} type="button" aria-pressed={filter === g.id} onClick={() => choose(g.id)}>
                  {g.label}
                  <span>{pad(g.count)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {shown} projects shown
        </p>
      </header>

      <div className="ew-stage em-wrap pb-24 pt-14 md:pt-20">
        <ul className="ew-grid">
          {cards.map((c, i) => (
            <li key={c.slug} className="ew-cell" hidden={filter !== "all" && c.group !== filter}>
              <div className="ew-tilt h-full">
                <Link href={c.href} className="ew-card">
                  {c.image ? (
                    <div className="ew-card__shot">
                      <Image
                        src={c.image.src}
                        alt={c.image.alt}
                        fill
                        sizes="(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 31vw"
                        className="object-cover object-top"
                      />
                    </div>
                  ) : (
                    <div className="ew-card__plate" data-tone={TONES[i % TONES.length]} aria-hidden="true">
                      <span className="em-label !text-current opacity-70">{c.category}</span>
                      <span className="ew-card__plate-title">{c.title}</span>
                      <span className="ew-card__plate-mark">{pad(i + 1)}</span>
                    </div>
                  )}
                  <div className="ew-card__meta">
                    <span className="em-label">
                      {pad(i + 1)} · {c.year}
                    </span>
                    <h2 className="ew-card__title">{c.title}</h2>
                    <p className="ew-card__summary">{c.summary}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <span className="em-chip" data-kind={c.status.kind}>
                        {c.status.label}
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
