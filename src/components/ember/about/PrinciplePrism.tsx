"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export interface Principle {
  title: string;
  body: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The principles on a seven-sided prism that turns one face per step of scroll while the section holds the screen.
 * Faces turning away dim. Without motion it is simply a numbered list.
 */
export function PrinciplePrism({ principles }: { principles: Principle[] }) {
  const root = useRef<HTMLElement>(null);
  const n = principles.length;
  const step = 360 / n;

  useGSAP(
    () => {
      const el = root.current!;
      const stage = el.querySelector<HTMLElement>(".ab-prism__stage")!;
      const cyl = el.querySelector<HTMLElement>(".ab-prism__cyl")!;
      const faces = gsap.utils.toArray<HTMLElement>(".ab-prism__face", el);
      const count = el.querySelector<HTMLElement>("[data-prism-count]")!;
      const bar = el.querySelector<HTMLElement>(".ab-prism__bar i")!;
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference) and (min-width: 768px)", () => {
        el.classList.add("is-live");
        const shade = (turn: number) => {
          let front = 0;
          faces.forEach((f, i) => {
            // How far this face has turned away from the viewer, 0 to 180 degrees.
            const off = Math.abs((((i * step + turn) % 360) + 540) % 360 - 180);
            if (off < step / 2) front = i;
            gsap.set(f, { opacity: Math.max(0.12, 1 - off / (step * 1.6)) });
          });
          count.textContent = pad(front + 1);
        };
        const state = { turn: 0 };
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: {
            trigger: stage,
            start: "top top",
            end: () => `+=${window.innerHeight * (n - 1) * 0.75}`,
            pin: true,
            scrub: 0.7,
            invalidateOnRefresh: true,
            onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
          },
          onUpdate: () => {
            gsap.set(cyl, { rotationX: state.turn });
            shade(state.turn);
          },
        });
        for (let i = 1; i < n; i++) tl.to(state, { turn: -i * step, duration: 1 }).to({}, { duration: 0.35 });
        shade(0);
        return () => el.classList.remove("is-live");
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="ab-prism" aria-labelledby="ab-prism-title" style={{ "--n": n } as React.CSSProperties}>
      <div className="ab-prism__stage">
        <div className="em-wrap ab-prism__head">
          <div>
            <p className="em-label mb-4">( How I work · {pad(n)} principles )</p>
            <h2 id="ab-prism-title" className="em-display ab-prism__title">
              Rules I keep
            </h2>
          </div>
          <div className="ab-prism__meter" aria-hidden="true">
            <p className="em-label">
              <span data-prism-count>01</span> / {pad(n)}
            </p>
            <span className="ab-prism__bar">
              <i />
            </span>
          </div>
        </div>
        <div className="ab-prism__view">
          <ol className="ab-prism__cyl">
            {principles.map((p, i) => (
              <li key={p.title} className="ab-prism__face" style={{ "--a": `${i * step}deg` } as React.CSSProperties}>
                <span className="ab-prism__num">{pad(i + 1)}</span>
                <div>
                  <h3 className="ab-prism__face-title">{p.title}</h3>
                  <p className="ab-prism__face-body">{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
