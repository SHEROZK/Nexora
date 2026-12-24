"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MOTION_OK } from "@/lib/reducedMotion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface Layer {
  name: string;
  line: string;
}

interface Props {
  text: string;
  keys: string[];
  layers: [Layer, Layer, Layer, Layer];
  /** A real screenshot for the interface plane. */
  shot: { src: string; alt: string };
  /** The channels one backend serves, read off a real project. */
  channels: string[];
  /** The records that backend keeps. */
  records: string[];
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * "From the interface down to the database", built as an exploded stack in CSS 3D. The four planes start
 * pressed together and come apart in depth as the section scrolls, the statement lighting up word by word,
 * and the layer list following which plane has just lifted.
 */
export function EmberStack({ text, keys, layers, shot, channels, records }: Props) {
  const root = useRef<HTMLElement>(null);
  const words = text.split(" ");

  useGSAP(
    () => {
      const el = root.current!;
      const planes = gsap.utils.toArray<HTMLElement>(".em-plane", el);
      const items = gsap.utils.toArray<HTMLElement>(".em-layers li", el);
      const wordEls = gsap.utils.toArray<HTMLElement>(".em-word", el);
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        el.classList.add("is-live");
        const n = planes.length;
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: el.querySelector(".em-stack__pin"),
            start: "top top",
            end: () => `+=${window.innerHeight * 2.2}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const active = Math.min(n - 1, Math.floor(self.progress * n * 1.05));
              items.forEach((li, i) => li.classList.toggle("is-on", i === active));
              wordEls.forEach((w, i) => w.classList.toggle("is-lit", i / wordEls.length < self.progress * 1.25));
            },
          },
        });
        // The whole object turns a little as it opens, so its depth reads.
        tl.fromTo(".em-stack__object", { rotateX: 62, rotateZ: -42, y: 40 }, { rotateX: 54, rotateZ: -30, y: 0, duration: 1 }, 0);
        // Planes lift off one another; the top one (the interface) travels furthest. Less on a phone.
        const step = window.innerWidth < 1000 ? 62 : 118;
        planes.forEach((p, i) => {
          const lift = (n - 1 - i) * 1;
          tl.fromTo(p, { z: lift * 6 }, { z: lift * step, duration: 0.8, ease: "power2.inOut" }, 0.08 + i * 0.04);
        });
        return () => el.classList.remove("is-live");
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="em-stack" aria-labelledby="em-stack-title">
      <div className="em-stack__pin">
        <div className="em-wrap em-stack__grid">
          <div className="em-stack__copy">
            <p className="em-label mb-6">( What I do )</p>
            <h2 id="em-stack-title" className="em-stack__text">
              {words.map((w, i) => {
                const bare = w.toLowerCase().replace(/[^a-z]/g, "");
                return (
                  <span key={i} className={keys.includes(bare) ? "em-word is-key" : "em-word"}>
                    {w}{" "}
                  </span>
                );
              })}
            </h2>
            <ol className="em-layers">
              {layers.map((l, i) => (
                <li key={l.name} className={i === 0 ? "is-on" : undefined}>
                  <span className="em-label">{pad(i + 1)}</span>
                  <div>
                    <p className="em-layers__name">{l.name}</p>
                    <p className="em-layers__line">{l.line}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="em-stack__scene" aria-hidden="true">
            <div className="em-stack__object">
              {/* 01 Interface: a real screen. */}
              <div className="em-plane em-plane--ui">
                <Image src={shot.src} alt={shot.alt} fill sizes="(max-width: 900px) 80vw, 520px" className="object-cover object-top" />
                <span className="em-plane__tag">{layers[0].name}</span>
              </div>
              {/* 02 System: one backend, every channel. */}
              <div className="em-plane em-plane--system">
                <svg viewBox="0 0 520 340" className="em-plane__svg">
                  {channels.map((c, i) => {
                    const x = 60 + (i * 400) / Math.max(1, channels.length - 1);
                    return (
                      <g key={c}>
                        <path d={`M260 210 C260 150 ${x} 160 ${x} 96`} />
                        <rect x={x - 46} y={56} width={92} height={40} rx={8} />
                        <text x={x} y={81}>
                          {c}
                        </text>
                      </g>
                    );
                  })}
                  <rect className="is-core" x={170} y={200} width={180} height={64} rx={12} />
                  <text className="is-core" x={260} y={238}>
                    One backend
                  </text>
                </svg>
                <span className="em-plane__tag">{layers[1].name}</span>
              </div>
              {/* 03 Data: the records it keeps. */}
              <div className="em-plane em-plane--data">
                <div className="em-plane__table">
                  {records.map((r) => (
                    <div key={r} className="em-plane__row">
                      <span>{r}</span>
                      <i />
                      <i />
                      <i />
                    </div>
                  ))}
                </div>
                <span className="em-plane__tag">{layers[2].name}</span>
              </div>
              {/* 04 Intelligence: a model with a narrow job. */}
              <div className="em-plane em-plane--ai">
                <svg viewBox="0 0 520 340" className="em-plane__svg">
                  {Array.from({ length: 3 }, (_, col) =>
                    Array.from({ length: 4 - (col % 2) }, (_, row) => {
                      const x = 150 + col * 110;
                      const y = 90 + row * 55 + (col % 2) * 27;
                      return <circle key={`${col}-${row}`} cx={x} cy={y} r={9} />;
                    }),
                  )}
                  {Array.from({ length: 4 }, (_, a) =>
                    Array.from({ length: 3 }, (_, b) => (
                      <line key={`l${a}-${b}`} x1={150} y1={90 + a * 55} x2={260} y2={117 + b * 55} />
                    )),
                  )}
                  {Array.from({ length: 3 }, (_, a) =>
                    Array.from({ length: 4 }, (_, b) => (
                      <line key={`r${a}-${b}`} x1={260} y1={117 + a * 55} x2={370} y2={90 + b * 55} />
                    )),
                  )}
                </svg>
                <span className="em-plane__tag">{layers[3].name}</span>
              </div>
              <div className="em-stack__shadow" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
