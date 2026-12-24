import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { adjacentProjects, getProject, projectIndex, projects, type Project, type ProjectImage } from "@/content/projects";
import { landingPath, landingsFor } from "@/content/landings";
import { OrderMachine } from "@/components/interactive/OrderMachine";
import { PipelineExplorer } from "@/components/interactive/PipelineExplorer";
import { ProjectVisual, visualCaption } from "@/components/projects/ProjectVisual";
import { VideoPlayer } from "@/components/ui/VideoPlayer";
import { emberPath } from "@/components/ember/routes";
import { CaseMotion } from "@/components/ember/work/CaseMotion";
import { breadcrumbSchema, pageMetadata, projectSchema } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { alt as caseStudyCardAlt } from "./opengraph-image";
import "../work.css";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return pageMetadata({
    title: `${project.title}: ${project.category}`,
    description: project.summary,
    path: `/work/${project.slug}`,
    type: "article",
    image: { url: `/work/${project.slug}/opengraph-image`, alt: caseStudyCardAlt },
  });
}

const NEXT_SLATS = 10;

/** An image through the optimiser, for the places that need it as a CSS background. */
const optimised = (src: string, width = 1200) => `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;

/** Strips (wider than 4:1) scroll sideways; everything else is a print. */
const isStrip = (image: ProjectImage) => image.width / image.height > 4;

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="ec-block">
      <h2 data-ec-split>{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function Prose({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div className="ec-prose">
      {paragraphs.map((text, i) => (
        <p key={i}>{text}</p>
      ))}
    </div>
  );
}

function Lines({ items }: { items: string[] }) {
  return (
    <ul className="ec-lines">
      {items.map((item) => (
        <li key={item} data-ec-item>
          {item}
        </li>
      ))}
    </ul>
  );
}

function Strip({ image, figure }: { image: ProjectImage; figure: number }) {
  return (
    <figure className="min-w-0">
      <div
        className="-mx-[var(--em-gutter)] overflow-x-auto border-y border-[var(--em-line)]"
        tabIndex={0}
        role="group"
        aria-label={`${image.alt} Scroll sideways to see all of it.`}
      >
        <Image src={image.src} width={image.width} height={image.height} alt={image.alt} sizes="160vw" className="block h-auto w-[160vw] max-w-none md:w-full" />
      </div>
      <figcaption className="em-label mt-3 normal-case tracking-normal">
        Fig. {figure}: {image.caption}
      </figcaption>
    </figure>
  );
}

/** The address is read inside a loading boundary, as on the live case studies. */
export default function CaseStudyPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[70svh]" aria-busy="true" />}>
      <CaseStudy params={params} />
    </Suspense>
  );
}

async function CaseStudy({ params }: Props) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const { previous, next } = adjacentProjects(project.slug);
  const related = landingsFor(project.slug);
  const number = projectIndex(project.slug);
  const prints = project.images.filter((image) => !isStrip(image));
  const strips = project.images.filter(isStrip);
  const lead = prints[0];
  const deck = prints.slice(1);
  const nextShot = next.images.find((image) => !isStrip(image));
  // Long titles step down so they stay on one or two lines.
  const titleSize = `clamp(3rem, ${Math.min(16, 150 / project.title.length).toFixed(1)}vw, 15rem)`;
  let figure = 0;

  return (
    <article className="ew-palette">
      <JsonLd data={projectSchema(project)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Work", path: "/work" },
          { name: project.title, path: `/work/${project.slug}` },
        ])}
      />
      <CaseMotion>
        <header className="ew-head em-wrap" data-coder-stage="desk">
          <Link href={emberPath("/work")} className="em-label inline-flex min-h-11 items-center gap-2 transition-colors hover:!text-[var(--em-blood)]" data-ec-fade>
            <span aria-hidden="true">←</span> All work · {number} of {String(projects.length).padStart(2, "0")}
          </Link>
          <h1 className="ew-title mt-4 break-words" style={{ fontSize: titleSize }} aria-label={project.title}>
            {project.title.split(" ").map((word, w, words) => (
              <span key={w} className="ew-word" aria-hidden="true">
                {[...word].map((ch, i) => (
                  <span
                    key={i}
                    className="ew-char"
                    data-ec-char
                    // The pixel coder's desk stands on the last letter of the title.
                    {...(w === words.length - 1 && i === word.length - 1 ? { "data-coder-anchor": "", "data-coder-at": "top" } : {})}
                  >
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-12">
            <p className="text-[clamp(1.2rem,1.7vw,1.55rem)] leading-snug md:col-span-6" data-ec-fade>
              {project.summary}
            </p>
            <dl className="border-t border-[var(--em-line)] md:col-span-5 md:col-start-8" data-ec-fade>
              {(
                [
                  ["Status", <span key="s" className="em-chip" data-kind={project.status.kind}>{project.status.label}</span>],
                  ["Role", project.role.title],
                  ["Year", project.year],
                  ["Type", project.category],
                ] as const
              ).map(([term, value]) => (
                <div key={term} className="grid grid-cols-[5.5rem_1fr] items-center gap-4 border-b border-[var(--em-line)] py-3.5">
                  <dt className="em-label">{term}</dt>
                  <dd className="font-semibold leading-snug">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </header>

        {/* The main screen, in a frame that arrives tilted back and lies flat. Without one, the project's diagram. */}
        <div className="ec-frame-stage em-wrap mt-16 md:mt-24">
          <figure className="mx-auto max-w-[78rem]">
            <div className="ec-frame">
              <div className="ec-frame__bar" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
              <div className="ec-frame__screen" style={{ aspectRatio: lead ? `${lead.width} / ${lead.height}` : "16 / 10" }}>
                {lead ? (
                  <Image src={lead.src} alt={lead.alt} fill priority sizes="(max-width: 1300px) 92vw, 78rem" className="object-cover object-top" />
                ) : (
                  <ProjectVisual project={project} />
                )}
              </div>
            </div>
            <figcaption className="em-label mt-4 normal-case tracking-normal">
              {lead ? `Fig. ${++figure}: ${lead.caption}` : visualCaption(project)}
            </figcaption>
          </figure>
        </div>

        {deck.length > 0 ? (
          <section aria-label="More screens" className="ec-deck em-wrap mt-24 md:mt-32">
            <div className="ec-deck__stage">
              {deck.map((image) => (
                <figure key={image.src} className="ec-deck__card" style={{ "--r": (image.width / image.height).toFixed(3) } as React.CSSProperties}>
                  <div className="relative overflow-hidden rounded-[0.7rem]" style={{ aspectRatio: `${image.width} / ${image.height}` }}>
                    <Image src={image.src} alt={image.alt} fill sizes="(max-width: 900px) 92vw, 46rem" className="object-cover object-top" />
                  </div>
                  <figcaption className="em-label normal-case tracking-normal">
                    Fig. {++figure}: {image.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        {strips.length > 0 || project.video || lead ? (
          <div className="em-wrap mt-20 grid gap-16 md:mt-28">
            {strips.map((image) => (
              <Strip key={image.src} image={image} figure={++figure} />
            ))}
            {project.video ? (
              <figure className="md:w-[84%]">
                <VideoPlayer video={project.video} title={project.title} />
                <figcaption className="em-label mt-3 normal-case tracking-normal">
                  Fig. {++figure}: {project.video.caption || "Video"}
                </figcaption>
              </figure>
            ) : null}
            {lead ? (
              <figure className="md:ml-auto md:w-[64%]">
                <div className="aspect-[16/10] overflow-hidden rounded-[1rem] border border-[var(--em-line)]">
                  <ProjectVisual project={project} />
                </div>
                <figcaption className="em-label mt-3 normal-case tracking-normal">
                  Fig. {++figure}: {visualCaption(project)}
                </figcaption>
              </figure>
            ) : null}
          </div>
        ) : null}

        <div className="em-wrap mt-20 md:mt-28">
          <Blocks project={project} />
          {related.length > 0 ? (
            <Block title="Need something like this?">
              <ul className="flex flex-wrap gap-3">
                {related.map((landing) => (
                  <li key={landing.slug}>
                    <Link href={emberPath(landingPath(landing.slug))} className="em-btn em-btn--ghost h-auto whitespace-normal py-2.5">
                      {landing.name} <span aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}
        </div>

        {/* Next project: its screen cut into slats that spin away on hover, leaving the ink. */}
        <nav aria-label="More projects" className="em-wrap pb-24 pt-10">
          <Link href={emberPath(`/work/${previous.slug}`)} className="em-label mb-5 inline-flex min-h-11 items-center gap-2 hover:!text-[var(--em-blood)]">
            <span aria-hidden="true">←</span> Previous · {previous.title}
          </Link>
          <Link href={emberPath(`/work/${next.slug}`)} className="ec-next">
            {nextShot ? (
              <span className="ec-next__slats" aria-hidden="true">
                {Array.from({ length: NEXT_SLATS }, (_, i) => (
                  <span
                    key={i}
                    className="ec-next__slat"
                    style={
                      {
                        "--i": i,
                        "--n": NEXT_SLATS,
                        backgroundImage: `url("${optimised(nextShot.src)}")`,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </span>
            ) : null}
            <span className="ec-next__body">
              <span className="em-label !text-[rgb(239_233_223/0.7)]">Next project · {next.category}</span>
              <span className="ec-next__title">
                {next.title} <span aria-hidden="true">→</span>
              </span>
            </span>
          </Link>
        </nav>
      </CaseMotion>
    </article>
  );
}

function Blocks({ project }: { project: Project }) {
  return (
    <>
      <Block title="Where it stands">
        {project.status.note ? <p className="max-w-[66ch] text-[1.1875rem] leading-relaxed">{project.status.note}</p> : null}
        {project.facts.length > 0 ? (
          <dl className="mt-8 max-w-[66ch] border-t border-[var(--em-line)]">
            {project.facts.map((fact) => (
              <div key={fact.label} className="grid gap-x-6 gap-y-1 border-b border-[var(--em-line)] py-4 sm:grid-cols-[9rem_1fr]" data-ec-item>
                <dt className="em-label pt-1">{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {project.links.length > 0 ? (
          <div className="mt-8 flex flex-wrap gap-3">
            {project.links.map((link) => (
              <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="em-btn em-btn--ghost h-auto max-w-full flex-wrap whitespace-normal py-2.5 text-left">
                {link.label}
                {link.note ? <span className="text-[var(--em-muted)]">· {link.note}</span> : null}
                <span aria-hidden="true">↗</span>
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ))}
          </div>
        ) : (
          <p className="mt-6 text-[0.9375rem] text-[var(--em-muted)]">There is no public link for this project.</p>
        )}
      </Block>

      {project.problem.length > 0 ? (
        <Block title="The problem">
          <Prose paragraphs={project.problem} />
        </Block>
      ) : null}

      {project.goals.length > 0 ? (
        <Block title="Goals and constraints">
          <h3 className="em-label">It had to</h3>
          <div className="mt-3">
            <Lines items={project.goals} />
          </div>
          {project.constraints.length > 0 ? (
            <>
              <h3 className="em-label mt-10">Within these limits</h3>
              <div className="mt-3">
                <Lines items={project.constraints} />
              </div>
            </>
          ) : null}
        </Block>
      ) : null}

      {project.role.note || project.contribution.length > 0 ? (
        <Block title="My part">
          {project.role.note ? <p className="max-w-[66ch] text-[1.1875rem] leading-relaxed">{project.role.note}</p> : null}
          {project.contribution.length > 0 ? (
            <div className="mt-8">
              <Lines items={project.contribution} />
            </div>
          ) : null}
        </Block>
      ) : null}

      {project.overview.length > 0 || project.features.length > 0 ? (
        <Block title="What it is">
          <Prose paragraphs={project.overview} />
          {project.features.length > 0 ? (
            <dl className="mt-10 grid gap-x-10 sm:grid-cols-2">
              {project.features.map((feature) => (
                <div key={feature.title} className="border-t border-[var(--em-line)] py-5" data-ec-item>
                  <dt className="text-[1.0625rem] font-semibold">{feature.title}</dt>
                  <dd className="mt-2 text-[0.9375rem] leading-relaxed text-[var(--em-fg-2)]">{feature.body}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </Block>
      ) : null}

      {project.decisions.length > 0 ? (
        <Block title="Decisions and trade-offs">
          <ol className="max-w-[66ch]">
            {project.decisions.map((decision, i) => (
              <li key={decision.title} className="border-t border-[var(--em-line)] py-7" data-ec-item>
                <h3 className="flex items-baseline gap-4 text-[1.25rem] font-semibold tracking-tight">
                  <span className="em-label !text-[var(--em-blood)]">{String(i + 1).padStart(2, "0")}</span>
                  {decision.title}
                </h3>
                <p className="mt-3 leading-relaxed text-[var(--em-fg-2)]">{decision.body}</p>
                <p className="mt-4 border-l-2 border-[var(--em-blood)] pl-4 text-[0.9375rem] leading-relaxed">
                  <span className="font-semibold text-[var(--em-blood)]">The cost. </span>
                  {decision.tradeoff}
                </p>
              </li>
            ))}
          </ol>
        </Block>
      ) : null}

      {project.demo ? (
        <section className="ec-block">
          <h2 data-ec-split>Try it</h2>
          <div className="min-w-0">
            <p className="mb-10 max-w-[60ch] leading-relaxed text-[var(--em-fg-2)]">
              {project.demo === "orders"
                ? "A small model of the order and payment rules, written for this site. It runs in your browser and is not connected to the restaurant. Every button is live, including the ones the server would refuse."
                : "A model of the stage machine. No AI runs here. It shows the control flow: where the pipeline stops for a person, and what an edit sends back to be redone."}
            </p>
            {project.demo === "orders" ? <OrderMachine /> : <PipelineExplorer />}
          </div>
        </section>
      ) : null}

      <Block title={project.implementation.length > 0 ? "How it is built" : "Built with"}>
        {project.implementation.length > 0 ? <Lines items={project.implementation} /> : null}
        <ul className={`flex flex-wrap gap-2 ${project.implementation.length > 0 ? "mt-8" : ""}`}>
          {project.stack.map((tool) => (
            <li key={tool} className="em-chip !normal-case !tracking-normal before:!hidden">
              {tool}
            </li>
          ))}
        </ul>
      </Block>

      {project.challenges.length > 0 ? (
        <Block title="Hard problems">
          <ol className="max-w-[66ch]">
            {project.challenges.map((challenge) => (
              <li key={challenge.problem} className="border-t border-[var(--em-line)] py-7" data-ec-item>
                <p className="text-[1.125rem] leading-relaxed">{challenge.problem}</p>
                <p className="mt-3 leading-relaxed text-[var(--em-fg-2)]">{challenge.solution}</p>
              </li>
            ))}
          </ol>
        </Block>
      ) : null}

      {project.outcomes.length > 0 ? (
        <Block title="What can be verified">
          <dl className="max-w-[66ch]">
            {project.outcomes.map((outcome) => (
              <div key={outcome.label} className="grid gap-x-8 gap-y-1 border-t border-[var(--em-line)] py-6 sm:grid-cols-[10rem_1fr]" data-ec-item>
                <dt className="order-2 sm:col-start-2">
                  <span className="block text-[1.0625rem]">{outcome.label}</span>
                  <span className="mt-1 block text-[0.875rem] text-[var(--em-muted)]">{outcome.source}</span>
                </dt>
                <dd className="em-display order-1 text-[2.75rem] tabular-nums text-[var(--em-blood)] sm:col-start-1 sm:row-start-1">{outcome.value}</dd>
              </div>
            ))}
          </dl>
        </Block>
      ) : null}

      {project.limitations.length > 0 ? (
        <Block title="Limits and open work">
          <Lines items={project.limitations} />
        </Block>
      ) : null}
    </>
  );
}
