"use client";

import { useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { OrbitRings3D, RING_COUNTS, type OrbitControl, type RingTile } from "./OrbitRings3D";
import { emberPath } from "./routes";
import { MOTION_OK, MOTION_REDUCED } from "@/lib/reducedMotion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export interface OrbitProject {
  slug: string;
  title: string;
  category: string;
  summary: string;
  year: string;
  status: { kind: string; label: string };
  image: { src: string; alt: string } | null;
}

export type OrbitTile = RingTile;

interface Props {
  projects: OrbitProject[];
  tiles: OrbitTile[];
  total: number;
}

/** The project picture is cut into this many slats, which spin in one after another. */
const SLATS = 8;

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The work, in 3D. Every screenshot and studio plate turns on one of three rings in WebGL, each ring the opposite
 * way to its neighbour, on a tilted diagonal orbit with depth of field. The section pins; the rings spin open
 * from a single stack, then each featured project comes forward from the middle of the orbit, its picture
 * turning in on spinning slats, while its own tiles light up on the rings.
 */
export function EmberOrbit({ projects, tiles, total }: Props) {
  const root = useRef<HTMLElement>(null);
  const control = useRef<OrbitControl>({ open: 0, active: projects[0]?.slug ?? "" });

  // Deal the tiles round the rings in order, starting again from the top when they run out.
  const rings = useMemo(() => {
    let next = 0;
    return RING_COUNTS.map((count) =>
      Array.from({ length: count }, () => {
        const tile = tiles[next % tiles.length];
        next++;
        return tile;
      }),
    );
  }, [tiles]);

  useGSAP(
    () => {
      const el = root.current!;
      const stage = el.querySelector<HTMLElement>(".em-orbit__stage")!;
      const cards = gsap.utils.toArray<HTMLElement>(".em-orbit__card", el);
      const counter = el.querySelector<HTMLElement>("[data-orbit-count]")!;
      const bar = el.querySelector<HTMLElement>("[data-orbit-bar]")!;

      let active = -1;
      const show = (i: number) => {
        if (i === active) return;
        active = i;
        control.current.active = projects[i]?.slug ?? "";
        counter.textContent = pad(i + 1);
        cards.forEach((c, j) => c.toggleAttribute("inert", j !== i));
      };

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        el.classList.add("is-orbiting");
        const n = cards.length;
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: stage,
            start: "top top",
            end: () => `+=${window.innerHeight * (n * 0.9 + 0.3)}`,
            pin: true,
            scrub: 0.9,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const t = self.progress * tl.duration() - 0.15;
              show(Math.min(n - 1, Math.max(0, Math.floor(t + 0.15))));
              gsap.set(bar, { scaleX: self.progress });
            },
          },
        });

        // The rings spin open from a single stack while the section is still arriving, so they are already
        // turning when it pins.
        gsap.fromTo(
          control.current,
          { open: 0 },
          { open: 1, ease: "none", scrollTrigger: { trigger: stage, start: "top 90%", end: "top 10%", scrub: 0.6 } },
        );

        cards.forEach((card, i) => {
          const at = 0.15 + i;
          const slats = card.querySelectorAll(".em-slat");
          const parts = card.querySelectorAll("[data-orbit-part]");
          // Comes forward out of the orbit's middle, turning to face you...
          tl.fromTo(
            card,
            { autoAlpha: 0, z: -520, rotateY: -28, rotateX: 8, scale: 0.7 },
            { autoAlpha: 1, z: 0, rotateY: 0, rotateX: 0, scale: 1, duration: 0.45, ease: "expo.out" },
            at,
          );
          // ...while its picture turns in, slat by slat.
          tl.fromTo(slats, { rotateY: -92 }, { rotateY: 0, duration: 0.35, stagger: 0.03, ease: "power3.out" }, at + 0.04);
          tl.fromTo(parts, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25, stagger: 0.04, ease: "power3.out" }, at + 0.15);
          // ...and leaves the same way it came, unless it is the last one.
          if (i < n - 1) {
            tl.to(slats, { rotateY: 92, duration: 0.25, stagger: 0.025, ease: "power2.in" }, at + 0.72);
            tl.to(card, { autoAlpha: 0, z: -360, rotateY: 22, scale: 0.8, duration: 0.25, ease: "power2.in" }, at + 0.78);
          }
        });
        tl.to({}, { duration: 0.3 });
        show(0);

        return () => el.classList.remove("is-orbiting");
      });

      mm.add(MOTION_REDUCED, () => {
        control.current.open = 1;
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="work" className="em-orbit" aria-labelledby="em-work-title">
      <div className="em-wrap em-orbit__head">
        <div>
          <p className="em-label mb-5">( Selected work · {pad(projects.length)} )</p>
          <h2 id="em-work-title" className="em-display text-[clamp(3.5rem,10vw,10rem)]">
            Work
          </h2>
        </div>
        <p className="max-w-[38ch] text-[1.0625rem] leading-relaxed text-[var(--em-muted)]">
          Products built for real businesses, described as they are: what is live, what is still being built, and what is
          an experiment.
        </p>
      </div>

      <div className="em-orbit__stage">
        <OrbitRings3D tiles={rings} control={control} />

        <ol className="em-orbit__cards">
          {projects.map((p, i) => (
            <li key={p.slug} className="em-orbit__card">
              <Link href={emberPath(`/work/${p.slug}`)} className="em-orbit__link">
                <div className="em-orbit__shot">
                  {p.image ? (
                    Array.from({ length: SLATS }, (_, s) => (
                      <span key={s} className="em-slat" style={{ "--s": s, "--n": SLATS } as React.CSSProperties}>
                        <span className="em-slat__img">
                          <Image
                            src={p.image!.src}
                            alt={s === 0 ? p.image!.alt : ""}
                            fill
                            sizes="(max-width: 768px) 82vw, 560px"
                            className="object-cover object-top"
                          />
                        </span>
                      </span>
                    ))
                  ) : (
                    <span className="em-orbit__type">{p.category}</span>
                  )}
                </div>
                <div className="em-orbit__meta">
                  <span className="em-label" data-orbit-part>
                    {pad(i + 1)} · {p.year}
                  </span>
                  <h3 className="em-orbit__title" data-orbit-part>
                    {p.title}
                  </h3>
                  <p className="em-orbit__summary" data-orbit-part>
                    {p.summary}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-3" data-orbit-part>
                    <span className="em-chip" data-kind={p.status.kind}>
                      {p.status.label}
                    </span>
                    <span className="em-orbit__cta">
                      Read the case study <span aria-hidden="true">→</span>
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ol>

        <div className="em-orbit__foot em-wrap" aria-hidden="true">
          <p className="em-label">
            <span data-orbit-count>01</span> / {pad(projects.length)}
          </p>
          <span className="em-orbit__bar">
            <i data-orbit-bar />
          </span>
          <p className="em-label hidden sm:block">Drag to spin · scroll to turn</p>
        </div>
      </div>

      <div className="em-wrap em-orbit__after">
        <p className="max-w-[44ch] text-[1.0625rem] leading-relaxed text-[var(--em-muted)]">
          {total - projects.length} more websites, stores and AI tools in the archive, each with what it is and how far
          along it is.
        </p>
        <Link href={emberPath("/work")} className="em-btn em-btn--hot">
          See all {total} projects <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
