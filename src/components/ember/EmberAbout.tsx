"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { IconType } from "react-icons";
import {
  SiCloudflare,
  SiExpo,
  SiFastapi,
  SiFfmpeg,
  SiGithubactions,
  SiGreensock,
  SiNextdotjs,
  SiOllama,
  SiOnnx,
  SiPostgresql,
  SiPython,
  SiQwen,
  SiReact,
  SiSqlite,
  SiStripe,
  SiSupabase,
  SiTailwindcss,
  SiTelegram,
  SiTypescript,
  SiWordpress,
} from "react-icons/si";
import { emberPath } from "./routes";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface Props {
  name: string;
  role: string;
  intro: string;
  background: string;
  facts: readonly { label: string; value: string }[];
  principles: { title: string; body: string }[];
  /** How many projects name each tool in their stack. */
  usage: Record<string, number>;
  stats: { value: number; label: string }[];
  available: boolean;
  availability: string;
}

/** The tools, grouped by the layer of the stack they work on. `match` finds them in the projects' stack lists. */
const LAYERS: { name: string; tools: { label: string; match: string[]; icon: IconType | null }[] }[] = [
  {
    name: "Interface",
    tools: [
      { label: "Next.js", match: ["Next.js", "Next.js 16"], icon: SiNextdotjs },
      { label: "React", match: ["React", "React 19", "React Native"], icon: SiReact },
      { label: "TypeScript", match: ["TypeScript"], icon: SiTypescript },
      { label: "Tailwind CSS", match: ["Tailwind CSS"], icon: SiTailwindcss },
      { label: "Expo", match: ["Expo"], icon: SiExpo },
      { label: "GSAP", match: ["GSAP"], icon: SiGreensock },
      { label: "WordPress", match: ["WordPress"], icon: SiWordpress },
    ],
  },
  {
    name: "System",
    tools: [
      { label: "Python", match: ["Python"], icon: SiPython },
      { label: "FastAPI", match: ["FastAPI"], icon: SiFastapi },
      { label: "Telegram Mini Apps", match: ["Telegram Mini Apps", "aiogram"], icon: SiTelegram },
      { label: "Stripe", match: ["Stripe"], icon: SiStripe },
      { label: "GitHub Actions", match: ["GitHub Actions"], icon: SiGithubactions },
      { label: "Cloudflare Tunnel", match: ["Cloudflare Tunnel"], icon: SiCloudflare },
    ],
  },
  {
    name: "Data",
    tools: [
      { label: "PostgreSQL", match: ["PostgreSQL"], icon: SiPostgresql },
      { label: "Supabase", match: ["Supabase"], icon: SiSupabase },
      { label: "SQLite", match: ["SQLite"], icon: SiSqlite },
    ],
  },
  {
    name: "Intelligence",
    tools: [
      { label: "ComfyUI", match: ["ComfyUI API"], icon: null },
      { label: "Ollama", match: ["Ollama"], icon: SiOllama },
      { label: "Qwen", match: ["Qwen", "Qwen TTS"], icon: SiQwen },
      { label: "ONNX Runtime", match: ["ONNX Runtime"], icon: SiOnnx },
      { label: "FFmpeg", match: ["FFmpeg"], icon: SiFfmpeg },
    ],
  },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** The time in Dubai, ticking. Rendered only after mount, so the server and the browser never disagree. */
function DubaiClock() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit" });
    const tick = () => setNow(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 20_000);
    return () => window.clearInterval(id);
  }, []);
  return <span suppressHydrationWarning>{now ?? "--:--"}</span>;
}

/**
 * About: the studio in a 3D frame that turns toward the pointer, with an ID card on it; the story and the facts;
 * the numbers counting up from the real project list; the toolbox grouped by layer with real icons and how many
 * projects use each; and the principles over a wide photograph of the workspace.
 */
export function EmberAbout({ name, role, intro, background, facts, principles, usage, stats, available, availability }: Props) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // The studio frame stands up from lying back, and its picture drifts inside it.
        gsap.fromTo(
          ".em-ab__frame",
          { rotateX: 22, rotateY: -14, y: 60 },
          { rotateX: 0, rotateY: 0, y: 0, ease: "none", scrollTrigger: { trigger: ".em-ab__top", start: "top 85%", end: "top 25%", scrub: true } },
        );
        gsap.fromTo(".em-ab__frame img", { scale: 1.18, yPercent: -4 }, { scale: 1.02, yPercent: 4, ease: "none", scrollTrigger: { trigger: ".em-ab__top", start: "top bottom", end: "bottom top", scrub: true } });

        // Numbers count up once.
        gsap.utils.toArray<HTMLElement>("[data-count]").forEach((n) => {
          const to = Number(n.dataset.count);
          const obj = { v: 0 };
          gsap.to(obj, {
            v: to,
            duration: 1.6,
            ease: "power3.out",
            scrollTrigger: { trigger: n, start: "top 88%", once: true },
            onUpdate: () => (n.textContent = pad(Math.round(obj.v))),
          });
        });

        // Tool tiles are dealt onto the table, one layer after another.
        gsap.utils.toArray<HTMLElement>(".em-ab__layer").forEach((layer) => {
          gsap.from(layer.querySelectorAll(".em-tool"), {
            rotateX: -70,
            y: 30,
            opacity: 0,
            duration: 0.9,
            ease: "expo.out",
            stagger: 0.05,
            scrollTrigger: { trigger: layer, start: "top 85%" },
          });
        });

        // The workspace band opens from a strip to its full height.
        gsap.fromTo(
          ".em-ab__band",
          { clipPath: "inset(18% 8% 18% 8% round 28px)" },
          { clipPath: "inset(0% 0% 0% 0% round 28px)", ease: "none", scrollTrigger: { trigger: ".em-ab__band", start: "top 90%", end: "top 30%", scrub: true } },
        );
        gsap.fromTo(".em-ab__band img", { scale: 1.2 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".em-ab__band", start: "top bottom", end: "bottom top", scrub: true } });
        gsap.from(".em-ab__rule", {
          y: 50,
          opacity: 0,
          duration: 1,
          ease: "expo.out",
          stagger: 0.08,
          scrollTrigger: { trigger: ".em-ab__rules", start: "top 85%" },
        });
      });

      // The frame turns a little toward a fine pointer.
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => mm.revert();
      const frame = el.querySelector<HTMLElement>(".em-ab__tilt")!;
      const rx = gsap.quickTo(frame, "rotateX", { duration: 0.8, ease: "power3.out" });
      const ry = gsap.quickTo(frame, "rotateY", { duration: 0.8, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        const r = frame.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 10);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
      };
      const leave = () => {
        rx(0);
        ry(0);
      };
      frame.addEventListener("pointermove", move);
      frame.addEventListener("pointerleave", leave);
      return () => {
        frame.removeEventListener("pointermove", move);
        frame.removeEventListener("pointerleave", leave);
        mm.revert();
      };
    },
    { scope: root },
  );

  return (
    <section ref={root} id="about" className="em-ab" aria-labelledby="em-about-title">
      <div className="em-wrap">
        {/* 1. The studio and the story. */}
        <div className="em-ab__top">
          <div className="em-ab__visual">
            <div className="em-ab__tilt">
              <div className="em-ab__frame">
                <Image
                  src="/ember/ember-about-studio.webp"
                  alt="A developer's desk in a Dubai studio at golden hour, the skyline through the window"
                  fill
                  sizes="(max-width: 1000px) 90vw, 520px"
                  className="object-cover"
                />
              </div>
              <div className="em-ab__badge">
                <p className="em-label">Nexora · ID</p>
                <p className="em-ab__badge-name">{name}</p>
                <p className="em-ab__badge-role">{role}</p>
                <div className="em-ab__badge-row">
                  <span className="em-label">
                    Dubai · <DubaiClock />
                  </span>
                  <span className="em-ab__status" data-open={available || undefined}>
                    {availability}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="em-ab__story">
            <p className="em-label mb-5">( About )</p>
            <h2 id="em-about-title" className="em-display em-ab__title">
              Built across the whole stack, <span className="text-[var(--em-accent)]">because that is where products break</span>
            </h2>
            <p className="em-ab__lead">{intro}</p>
            <p className="em-ab__body">{background}</p>
            <dl className="em-ab__facts">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt className="em-label">{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={emberPath("/about")} className="em-btn em-btn--hot">
                Read the full story <span aria-hidden="true">→</span>
              </Link>
              <Link href={emberPath("/contact")} className="em-btn em-btn--ghost">
                Start a project
              </Link>
            </div>
          </div>
        </div>

        {/* 2. The numbers, from the project list. */}
        <ul className="em-ab__stats">
          {stats.map((s) => (
            <li key={s.label}>
              <span className="em-ab__num" data-count={s.value}>
                {pad(s.value)}
              </span>
              <span className="em-label">{s.label}</span>
            </li>
          ))}
        </ul>

        {/* 3. The toolbox, by layer. */}
        <div className="em-ab__toolbox">
          <div className="em-ab__toolhead">
            <p className="em-label">( Toolbox )</p>
            <h3 className="em-ab__h3">The tools behind the work, by layer</h3>
            <p className="em-ab__body max-w-[40ch]">Each tile counts the projects on this site that use it.</p>
          </div>
          <div className="em-ab__layers">
            {LAYERS.map((layer, li) => (
              <div key={layer.name} className="em-ab__layer">
                <p className="em-ab__layername">
                  <span className="em-label">{pad(li + 1)}</span> {layer.name}
                </p>
                <ul className="em-ab__tools">
                  {layer.tools.map((t) => {
                    const n = t.match.reduce((sum, m) => Math.max(sum, usage[m] ?? 0), 0);
                    const Icon = t.icon;
                    return (
                      <li key={t.label} className="em-tool">
                        <span className="em-tool__icon" aria-hidden="true">
                          {Icon ? <Icon /> : <b>{t.label.slice(0, 2)}</b>}
                        </span>
                        <span className="em-tool__name">{t.label}</span>
                        {n > 0 && (
                          <span className="em-tool__count">
                            {n} {n === 1 ? "project" : "projects"}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* 4. How the work is done, over the workspace. */}
        <div className="em-ab__band">
          <Image
            src="/ember/ember-about-desk.webp"
            alt="A workstation with a code editor, a dashboard and a notebook of system sketches"
            fill
            sizes="100vw"
            className="object-cover"
          />
          <div className="em-ab__rules">
            {principles.map((p, i) => (
              <article key={p.title} className="em-ab__rule">
                <span className="em-ab__rulenum">{pad(i + 1)}</span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
