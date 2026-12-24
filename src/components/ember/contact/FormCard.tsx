"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ContactForm } from "@/components/contact/ContactForm";
import { prefersReducedMotion } from "@/lib/reducedMotion";

/**
 * The real contact form on a card with depth. The card leans toward the pointer only while nobody is typing in it.
 * When the form reports that a message really was sent (it swaps itself for its "Message sent." status), the card
 * turns over to show it. Nothing here pretends a send happened.
 */
export function FormCard({ serverDelivery }: { serverDelivery: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const face = card.current;
    if (!el || !face) return;
    const reduced = prefersReducedMotion();

    // Turn over when the form is replaced by its sent status, and back when it returns.
    let hadForm = Boolean(face.querySelector("form"));
    const mo = new MutationObserver(() => {
      const hasForm = Boolean(face.querySelector("form"));
      if (hasForm === hadForm) return;
      hadForm = hasForm;
      face.classList.toggle("is-sent", !hasForm);
      if (reduced) return;
      gsap.fromTo(face, { rotateY: hasForm ? 180 : -180 }, { rotateY: 0, duration: 1.2, ease: "expo.out" });
    });
    mo.observe(face, { childList: true, subtree: true });

    if (reduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => mo.disconnect();
    const rx = gsap.quickTo(face, "rotateX", { duration: 0.9, ease: "power3.out" });
    const ry = gsap.quickTo(face, "rotateY", { duration: 0.9, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      if (face.contains(document.activeElement) && document.activeElement !== document.body) {
        rx(0);
        ry(0);
        return;
      }
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 5);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 4);
    };
    const leave = () => {
      rx(0);
      ry(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      mo.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={root} className="ct-form" data-tilt-in>
      <div ref={card} className="ct-form__card ep-tokens">
        <div className="ct-form__bar">
          <span className="em-label">Brief</span>
          <span className="em-label">{serverDelivery ? "Sent to the inbox" : "Opens your email app"}</span>
        </div>
        <ContactForm serverDelivery={serverDelivery} />
      </div>
    </div>
  );
}
