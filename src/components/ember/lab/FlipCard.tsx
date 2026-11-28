"use client";

import { useState } from "react";
import Link from "next/link";
import type { Experiment } from "@/content/experiments";

/**
 * An archive entry as an index card. The front says what was tried; the back, where there is one, says what it found.
 * It turns over on hover, on focus inside it, or with its button. Both sides are always in the document.
 */
export function FlipCard({ exp, index, href }: { exp: Experiment; index: number; href?: string }) {
  const [turned, setTurned] = useState(false);
  const hasBack = Boolean(exp.finding);
  const num = String(index + 1).padStart(2, "0");

  const link = href ? (
    <Link href={href} className="lab-card__link">
      {exp.linkLabel ?? "Open"} <span aria-hidden="true">→</span>
    </Link>
  ) : null;

  return (
    <li className="lab-card" data-deal>
      <div className={`lab-card__inner${hasBack ? " has-back" : ""}${turned ? " is-turned" : ""}`}>
        <article className="lab-card__face lab-card__front" aria-labelledby={`lab-card-${index}`}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="lab-card__num">{num}</span>
            <span className="em-label">
              {exp.kind} · {exp.year}
            </span>
          </div>
          <h3 id={`lab-card-${index}`} className="lab-card__title">
            {exp.title}
          </h3>
          <p className="lab-card__body">{exp.body}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
            {hasBack ? (
              <button type="button" className="lab-card__turn" aria-pressed={turned} onClick={() => setTurned((t) => !t)}>
                {turned ? "Turn back" : "What it found"} <span aria-hidden="true">↻</span>
              </button>
            ) : (
              link
            )}
          </div>
        </article>
        {hasBack && (
          <div className="lab-card__face lab-card__back">
            <span className="em-label lab-card__label">Finding · {num}</span>
            <p className="lab-card__finding">{exp.finding}</p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
              {link}
              <button type="button" className="lab-card__turn" onClick={() => setTurned(false)} tabIndex={turned ? 0 : -1}>
                Turn back <span aria-hidden="true">↺</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}
