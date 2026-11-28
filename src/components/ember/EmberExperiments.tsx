"use client";

import Image from "next/image";
import Link from "next/link";
import type { Experiment } from "@/content/experiments";
import ScrollStack, { ScrollStackItem } from "@/components/reactbits/ScrollStack";
import { emberPath } from "./routes";

/**
 * A picture of what each experiment is about: the demos as they run on this site, the Video Director's own pages
 * where the experiment was done on them, and two generated stills for the hardware-side ones. Keyed by title.
 */
const PICTURES: Record<string, { src: string; screen: boolean }> = {
  "Order rules simulator": { src: "/ember/live/demo-order-rules.webp", screen: true },
  "Stage machine explorer": { src: "/ember/live/demo-stage-machine.webp", screen: true },
  "Director model benchmark": { src: "/ember/ember-exp-gpu.webp", screen: false },
  "Resolution against face retention": { src: "/shots/vd-review-sheet.webp", screen: true },
  "Task router for language models": { src: "/ember/ember-exp-router.webp", screen: false },
  "Lettering removal on comic panels": { src: "/shots/vd-source-page.webp", screen: true },
};

/** Paper, ink and oxblood in turn: the whole palette, one surface per card. */
const TONES = ["em-card--paper", "em-card--ink", "em-card--blood"];

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The lab, as a stack of index cards (React Bits ScrollStack). Each experiment pins under the one before it,
 * which settles back and darkens a little, so the archive builds up as you read down it.
 */
export function EmberExperiments({ items }: { items: Experiment[] }) {
  return (
    <section id="experiments" className="em-lab" aria-labelledby="em-lab-title">
      <div className="em-wrap">
        <div className="mb-16 grid gap-6 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <p className="em-label mb-5">( The lab · {pad(items.length)} )</p>
            <h2 id="em-lab-title" className="em-display text-[clamp(3.5rem,10vw,10rem)]">
              Experi<span className="text-[var(--em-accent)]">ments</span>
            </h2>
          </div>
          <p className="max-w-[40ch] text-[1.0625rem] leading-relaxed text-[var(--em-muted)] md:col-span-5">
            Benchmarks, simulators and local tools. Some run on this site; the rest are written up with what they found,
            including when the answer was no.
          </p>
        </div>

        <ScrollStack
          useWindowScroll
          smoothScroll={false}
          itemDistance={140}
          itemStackDistance={22}
          stackPosition="12%"
          itemScale={0.035}
          baseScale={0.88}
          dimAmount={0.1}
          className="em-stack"
        >
          {items.map((exp, i) => (
            <ScrollStackItem key={exp.title} itemClassName={`em-card ${TONES[i % TONES.length]}`}>
              <article className="em-card__grid" aria-labelledby={`em-exp-${i}`}>
                <div className="em-card__text">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <span className="em-card__num">{pad(i + 1)}</span>
                    <span className="em-label em-card__label">
                      {exp.kind} · {exp.year}
                    </span>
                  </div>
                  <h3 id={`em-exp-${i}`} className="em-card__title">
                    {exp.title}
                  </h3>
                  <p className="em-card__body">{exp.body}</p>
                  {exp.finding && (
                    <p className="em-card__finding">
                      <span className="em-label em-card__label mb-2 block">What it found</span>
                      {exp.finding}
                    </p>
                  )}
                  {exp.href && (
                    <Link href={exp.href.startsWith("/") ? emberPath(exp.href) : exp.href} className="em-card__link">
                      {exp.linkLabel ?? "Open"} <span aria-hidden="true">→</span>
                    </Link>
                  )}
                </div>
                {PICTURES[exp.title] && (
                  <div className={PICTURES[exp.title].screen ? "em-card__plate is-screen" : "em-card__plate"}>
                    <Image
                      src={PICTURES[exp.title].src}
                      alt=""
                      fill
                      sizes="(max-width: 900px) 90vw, 460px"
                      className={PICTURES[exp.title].screen ? "object-cover object-left-top" : "object-cover"}
                    />
                  </div>
                )}
              </article>
            </ScrollStackItem>
          ))}
        </ScrollStack>
      </div>
    </section>
  );
}
