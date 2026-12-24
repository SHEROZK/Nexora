import type { Metadata } from "next";
import { pageMetadata, profilePageSchema } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import Link from "next/link";
import { site } from "@/config/site";
import { capabilityLayers } from "@/content/capabilities";
import { projects } from "@/content/projects";
import { KineticTitle } from "@/components/ember/lab/KineticTitle";
import { TiltScope } from "@/components/ember/lab/TiltScope";
import { AboutPhoto } from "@/components/ember/about/AboutPhoto";
import { PrinciplePrism, type Principle } from "@/components/ember/about/PrinciplePrism";
import { CapabilityStack, type StackLayer } from "@/components/ember/about/CapabilityStack";
import { emberPath } from "@/components/ember/routes";
import "./about.css";

const description =
  "How Nexora approaches product engineering, full-stack architecture and AI integration, and the skills behind it.";

export const metadata: Metadata = pageMetadata({ title: "About: how Nexora builds products and AI systems", description, path: "/about", type: "profile" });

// The same seven principles as the About page, where they are written.
const principles: Principle[] = [
  {
    title: "Start from what must never happen",
    body: "Before any screen, I write down the sentences the system has to keep true. An order is never delivered without payment. A tenant never sees an address before the visit is confirmed. A model never rewrites a line of dialogue. Those sentences become the architecture.",
  },
  {
    title: "One source of truth for each fact",
    body: "Totals are computed in one module. Transitions are decided by one state machine. When the website, the bot and the admin panel all call the same code, they cannot disagree about what a customer owes.",
  },
  {
    title: "AI is a component, not a product",
    body: "A model gets a narrow job, a schema it cannot step outside, and a person downstream wherever it is known to fail. I benchmark before I choose one, and I keep plain rules for anything that has a single right answer.",
  },
  {
    title: "Automate the boring, gate the risky",
    body: "A pipeline should resume after a crash, record what it did, and stop where a mistake would be expensive. The stopping points are part of the design, not an admission of failure.",
  },
  {
    title: "The interface is part of the system",
    body: "A state the server would refuse should never be a button someone can press. Interface design and backend design are the same decision made twice, so I prefer to make it once.",
  },
  {
    title: "Finished means operable",
    body: "Migrations, tests, a release that can roll back, and instructions the next person can follow. A feature without those is a demo.",
  },
  {
    title: "Say what is true",
    body: "Experiments are labelled experiments. Rule-based estimates are not called AI. A motion comic is not called animation. Clients make better decisions when the status is accurate.",
  },
];

export default function AboutPage() {
  const titles = Object.fromEntries(projects.map((p) => [p.slug, p.title]));
  const layers: StackLayer[] = capabilityLayers.map((l) => ({
    id: l.id,
    title: l.title,
    role: l.role,
    groups: l.groups,
    evidence: l.evidence.filter((slug) => titles[slug]).map((slug) => ({ href: emberPath(`/work/${slug}`), title: titles[slug] })),
  }));

  return (
    <>
      <JsonLd data={profilePageSchema(description)} />
      <TiltScope className="ab-page">
        <header className="ep-head em-wrap ab-head" data-coder-stage="pose">
          <div>
            <KineticTitle
              kicker="( About )"
              text="I work across the whole stack, because that is where products break"
              keys={["break"]}
              className="ab-head__title"
            />
            <p className="ep-lead mt-8" data-rise>
              {site.about.intro}
            </p>
            <div className="mt-9 flex flex-wrap gap-3" data-rise>
              <Link href={emberPath("/work")} className="em-btn em-btn--hot">
                See the work <span aria-hidden="true">→</span>
              </Link>
              <Link href={emberPath("/contact")} className="em-btn em-btn--ghost">
                Get in touch <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
          <AboutPhoto tag={`${site.location} · ${site.timezone}`} />
        </header>

        <PrinciplePrism principles={principles} />

        <CapabilityStack layers={layers} />

        <section className="ab-bg em-wrap" aria-labelledby="ab-bg-title">
          <h2 id="ab-bg-title" className="em-display text-[clamp(2.5rem,5vw,5rem)]" data-rise>
            Background
          </h2>
          <div>
            {site.about.background ? (
              <p className="ab-bg__text" data-rise>
                {site.about.background}
              </p>
            ) : null}
            <dl className="ab-bg__facts">
              {site.background.map((fact) => (
                <div key={fact.label} data-rise>
                  <dt className="em-label">{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </TiltScope>
    </>
  );
}
