import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { experiments } from "@/content/experiments";
import { FlowField } from "@/components/interactive/FlowField";
import { OrderMachine } from "@/components/interactive/OrderMachine";
import { PipelineExplorer } from "@/components/interactive/PipelineExplorer";
import { KineticTitle } from "@/components/ember/lab/KineticTitle";
import { TiltScope } from "@/components/ember/lab/TiltScope";
import { LabDrum } from "@/components/ember/lab/LabDrum";
import { FlipCard } from "@/components/ember/lab/FlipCard";
import { emberPath } from "@/components/ember/routes";
import "./lab.css";

const description =
  "Working models of real systems that run in the browser, plus an archive of local AI tools and measurements.";

export const metadata: Metadata = pageMetadata({ title: "Experiments: working models of real systems", description, path: "/experiments" });

/** Links into the site follow the preview; anything else is left alone. */
const local = (href?: string) => (href && href.startsWith("/") ? emberPath(href) : href);

const benches = [
  {
    id: "flow-field",
    title: "Flow field",
    body: "A few hundred particles following a noise field. Move the pointer to the right and their headings are snapped harder and harder to right angles, until drift becomes circuitry. The readout shows the one number the simulation is reading. It is the idea behind this whole site, drawn live: rough in, built out.",
    demo: "flow" as const,
  },
  {
    id: "order-rules",
    title: "Order rules simulator",
    body: "The order and payment rules from Food For Less as a pure function. Start an online order and try to send it to the kitchen before it is paid, or try to complete a delivery without the PIN. Every attempt, allowed or refused, is appended to the timeline.",
    demo: "orders" as const,
    link: { href: "/work/food-for-less", label: "The system these rules come from" },
  },
  {
    id: "stage-machine",
    title: "Stage machine explorer",
    body: "Thirteen stages, six of which stop for a person. Run it, approve the checkpoints, then go back and edit an early artifact to see what has to run again. No models are involved: this shows the control flow.",
    demo: "pipeline" as const,
    link: { href: "/work/video-director", label: "The pipeline this models" },
  },
];

export default function ExperimentsPage() {
  const names = [...new Set(["Flow field", ...experiments.map((e) => e.title)])];

  return (
    <TiltScope className="lab-page">
      <header className="ep-head em-wrap lab-head" data-coder-stage="drum">
        <div className="lab-head__text">
          <KineticTitle kicker={`( The lab · ${String(names.length).padStart(2, "0")} )`} text="Small working models of real systems" keys={["working"]} />
          <p className="ep-lead mt-8" data-rise>
            Three things here run in your browser. None is a recording, and none pretends to be a production system: they are
            ideas reduced until you can hold them.
          </p>
          <ol className="lab-index mt-10" data-rise>
            {benches.map((b, i) => (
              <li key={b.id}>
                <a href={`#${b.id}`}>
                  <span className="em-label">{String(i + 1).padStart(2, "0")}</span>
                  {b.title}
                  <span aria-hidden="true">↓</span>
                </a>
              </li>
            ))}
            <li>
              <a href="#archive">
                <span className="em-label">{String(benches.length + 1).padStart(2, "0")}</span>
                The archive
                <span aria-hidden="true">↓</span>
              </a>
            </li>
          </ol>
        </div>
        <LabDrum names={names} />
      </header>

      {benches.map((b, i) => (
        <section key={b.id} id={b.id} aria-labelledby={`${b.id}-title`} className="lab-bench-section em-wrap">
          <div className="lab-bench-section__head">
            <p className="em-label" data-rise>
              Bench {String(i + 1).padStart(2, "0")} · Runs in your browser
            </p>
            <h2 id={`${b.id}-title`} className="em-display lab-bench-section__title" data-rise>
              {b.title}
            </h2>
            <p className="lab-bench-section__body" data-rise>
              {b.body}
            </p>
          </div>
          <div className="lab-bench" data-tilt-in>
            <div className="lab-bench__bar">
              <span className="em-label">Bench {String(i + 1).padStart(2, "0")}</span>
              <span className="em-label">{b.title}</span>
            </div>
            <div className={`lab-bench__body ep-tokens lab-bench__body--${b.demo}`}>
              {b.demo === "flow" && <FlowField className="h-[64svh] min-h-[22rem]" />}
              {b.demo === "orders" && <OrderMachine />}
              {b.demo === "pipeline" && <PipelineExplorer />}
            </div>
          </div>
          {b.link && (
            <Link href={emberPath(b.link.href)} className="lab-bench-section__link" data-rise>
              {b.link.label} <span aria-hidden="true">→</span>
            </Link>
          )}
        </section>
      ))}

      <section id="archive" aria-labelledby="archive-title" className="lab-archive em-wrap">
        <div className="grid gap-6 md:grid-cols-12 md:items-end">
          <h2 id="archive-title" className="em-display text-[clamp(3rem,8vw,8rem)] md:col-span-7" data-rise>
            The <span className="text-[var(--em-blood)]">archive</span>
          </h2>
          <p className="ep-lead md:col-span-5" data-rise>
            Tools and measurements from local AI work. Where something was learned, the finding is on the back of the card.
          </p>
        </div>
        <ul className="lab-cards">
          {experiments.map((exp, i) => (
            <FlipCard key={exp.title} exp={exp} index={i} href={local(exp.href)} />
          ))}
        </ul>
      </section>
    </TiltScope>
  );
}
