"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { MOTION_OK } from "@/lib/reducedMotion";

gsap.registerPlugin(useGSAP);

/**
 * An envelope in 3D: the flap swings open on its hinge, and a letter rises out of it carrying what a useful first
 * message covers. The envelope turns slightly toward the pointer. Under reduced motion it rests open.
 */
export function Envelope({ items }: { items: string[] }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const body = el.querySelector<HTMLElement>(".ct-env__body")!;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        el.classList.add("is-live");
        const tl = gsap.timeline({ delay: 0.55, defaults: { ease: "expo.out" } });
        tl.fromTo(body, { rotateX: 58, rotateZ: -12, y: 120, opacity: 0 }, { rotateX: 14, rotateZ: -4, y: 0, opacity: 1, duration: 1.6 })
          .fromTo(".ct-env__flap", { rotateX: 0 }, { rotateX: 178, duration: 1.2, ease: "power3.inOut" }, "-=0.7")
          .set(".ct-env__flap", { zIndex: 0 })
          .fromTo(".ct-env__letter", { yPercent: 0 }, { yPercent: () => (window.innerWidth < 640 ? -80 : -62), duration: 1.5 }, "-=0.25")
          .fromTo(".ct-env__letter li", { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.8, stagger: 0.09 }, "-=1");

        if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const ry = gsap.quickTo(body, "rotateY", { duration: 1, ease: "power3.out" });
        const rx = gsap.quickTo(body, "rotateX", { duration: 1, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          ry((e.clientX / window.innerWidth - 0.5) * 16);
          rx(14 - (e.clientY / window.innerHeight - 0.5) * 10);
        };
        window.addEventListener("pointermove", move);
        return () => {
          window.removeEventListener("pointermove", move);
          el.classList.remove("is-live");
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className="ct-env" data-coder-anchor="">
      <div className="ct-env__body">
        <span className="ct-env__back" aria-hidden="true" />
        <div className="ct-env__letter" data-coder-target="">
          <p className="em-label">A useful first message covers</p>
          <ul>
            {items.map((item, i) => (
              <li key={item}>
                <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <span className="ct-env__pocket" aria-hidden="true" />
        <span className="ct-env__flap" aria-hidden="true" />
        <span className="ct-env__seal" aria-hidden="true" />
      </div>
    </div>
  );
}
