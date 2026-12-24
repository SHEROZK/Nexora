"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MOTION_OK } from "@/lib/reducedMotion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export interface StackLayer {
  id: string;
  title: string;
  role: string;
  groups: { label: string; items: string[] }[];
  evidence: { href: string; title: string }[];
}

/**
 * Skills by layer, drawn as a 3D stack of plates seen from above: interface on top, delivery at the bottom.
 * The plates spread apart as the section scrolls; the layer being read (or pointed at) lifts out and turns oxblood.
 * The written list beside it is the content; the stack is its picture.
 */
export function CapabilityStack({ layers }: { layers: StackLayer[] }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const el = root.current!;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          el.querySelector(".ab-stack__iso"),
          { "--gap": "10px", rotateZ: -28 },
          {
            "--gap": "64px",
            rotateZ: -40,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top 80%", end: "center center", scrub: 0.8 },
          },
        );
      });
      gsap.utils.toArray<HTMLElement>(".ab-layer", el).forEach((row, i) => {
        ScrollTrigger.create({ trigger: row, start: "top 55%", end: "bottom 55%", onToggle: (self) => self.isActive && setActive(i) });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="ab-stack em-wrap" aria-labelledby="ab-stack-title">
      <div className="ab-stack__intro">
        <p className="em-label mb-4" data-rise>
          ( Skills )
        </p>
        <h2 id="ab-stack-title" className="em-display text-[clamp(2.75rem,6.5vw,6.5rem)]" data-rise>
          By the layer they <span className="text-[var(--em-blood)]">live</span> in
        </h2>
        <p className="ep-lead mt-6" data-rise>
          No percentage bars. Each layer lists what I have used on real work and links to where you can see it.
        </p>
      </div>

      <div className="ab-stack__grid">
        <div className="ab-stack__visual" aria-hidden="true">
          <div className="ab-stack__view">
            <div className="ab-stack__iso">
              {layers.map((layer, i) => (
                <div
                  key={layer.id}
                  className={`ab-plate${active === i ? " is-on" : ""}`}
                  style={{ "--level": layers.length - 1 - i } as React.CSSProperties}
                >
                  <span className="ab-plate__num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="ab-plate__title">{layer.title}</span>
                  <span className="ab-plate__items">{layer.groups[0]?.items.slice(0, 4).join(" · ")}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <ol className="ab-stack__list">
          {layers.map((layer, i) => (
            <li
              key={layer.id}
              className={`ab-layer${active === i ? " is-on" : ""}`}
              onPointerEnter={() => setActive(i)}
              onFocusCapture={() => setActive(i)}
            >
              <div className="flex items-baseline gap-4">
                <span className="em-label ab-layer__num">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="ab-layer__title">{layer.title}</h3>
              </div>
              <p className="ab-layer__role">{layer.role}</p>
              <dl className="ab-layer__groups">
                {layer.groups.map((g) => (
                  <div key={g.label}>
                    <dt className="em-label">{g.label}</dt>
                    <dd>{g.items.join(", ")}</dd>
                  </div>
                ))}
              </dl>
              {layer.evidence.length > 0 && (
                <p className="ab-layer__evidence">
                  <span className="em-label">Seen in</span>
                  {layer.evidence.map((e) => (
                    <Link key={e.href} href={e.href}>
                      {e.title}
                    </Link>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
