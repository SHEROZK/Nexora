import { site } from "@/config/site";
import { experiments } from "@/content/experiments";
import { featuredProjects, projects } from "@/content/projects";
import { EmberHero } from "@/components/ember/EmberHero";
import { EmberStack } from "@/components/ember/EmberStack";
import { EmberOrbit, type OrbitProject, type OrbitTile } from "@/components/ember/EmberOrbit";
import { EmberExperiments } from "@/components/ember/EmberExperiments";
import { EmberAbout } from "@/components/ember/EmberAbout";

// Copied from the About page, where they are written in full.
const principles = [
  {
    title: "Start from what must never happen",
    body: "Before any screen, I write down the sentences the system has to keep true. An order is never delivered without payment. A tenant never sees an address before the visit is confirmed. A model never rewrites a line of dialogue. Those sentences become the architecture.",
  },
  {
    title: "AI is a component, not a product",
    body: "A model gets a narrow job, a schema it cannot step outside, and a person downstream wherever it is known to fail. I benchmark before I choose one, and I keep plain rules for anything that has a single right answer.",
  },
  {
    title: "The interface is part of the system",
    body: "A state the server would refuse should never be a button someone can press. Interface design and backend design are the same decision made twice, so I prefer to make it once.",
  },
  {
    title: "Say what is true",
    body: "Experiments are labelled experiments. Rule-based estimates are not called AI. A motion comic is not called animation. Clients make better decisions when the status is accurate.",
  },
];

// Real screenshots of the live sites and of the demos on this site, captured for the rings, tagged with their project.
const LIVE: { src: string; slug: string }[] = [
  { src: "/ember/live/food-for-less-d.webp", slug: "food-for-less" },
  { src: "/ember/live/vega-trade-d.webp", slug: "vega-trade" },
  { src: "/ember/live/ivy-tile-d.webp", slug: "ivy-tile" },
  { src: "/ember/live/e-invoicing-copilot-d.webp", slug: "e-invoicing-copilot" },
  { src: "/ember/live/food-for-less-d-1.webp", slug: "food-for-less" },
  { src: "/ember/live/vega-ventures-d.webp", slug: "vega-ventures" },
  { src: "/ember/live/ivy-tile-d-1.webp", slug: "ivy-tile" },
  { src: "/ember/live/demo-order-rules.webp", slug: "food-for-less" },
  { src: "/ember/live/vega-trade-d-1.webp", slug: "vega-trade" },
  { src: "/ember/live/daftar-d.webp", slug: "daftar-a-complete-management-system" },
  { src: "/ember/live/food-for-less-d-22.webp", slug: "food-for-less" },
  { src: "/ember/live/ivy-tile-d-22.webp", slug: "ivy-tile" },
  { src: "/ember/live/demo-stage-machine.webp", slug: "video-director" },
  { src: "/ember/live/vega-trade-d-22.webp", slug: "vega-trade" },
];

function titleCase(s: string) {
  return s.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());
}

export default function HomePage() {
  const orbit: OrbitProject[] = featuredProjects.map((p) => ({
    slug: p.slug,
    title: p.title,
    category: p.category,
    summary: p.summary,
    year: p.year,
    status: { kind: p.status.kind, label: p.status.label },
    image: p.images[0]
      ? { src: p.images[0].src, alt: p.images[0].alt }
      : (() => {
          const live = LIVE.find((l) => l.slug === p.slug);
          return live ? { src: live.src, alt: `${p.title}, the live site` } : null;
        })(),
  }));

  // The rings: nothing but real screens. The project's own screenshots, dealt between the live captures.
  const shots: OrbitTile[] = projects.flatMap((p) => [...p.images, ...(p.mobile ? [p.mobile] : [])].map((img) => ({ src: img.src, slug: p.slug })));
  const tiles: OrbitTile[] = [];
  for (let i = 0; i < Math.max(shots.length, LIVE.length); i++) {
    if (shots[i]) tiles.push(shots[i]);
    if (LIVE[i]) tiles.push(LIVE[i]);
  }

  // How many projects name each tool, for the toolbox.
  const usage: Record<string, number> = {};
  for (const p of projects) for (const t of p.stack) usage[t] = (usage[t] ?? 0) + 1;
  const count = (kind: string) => projects.filter((p) => p.status.kind === kind).length;
  const stats = [
    { value: projects.length, label: "Projects" },
    { value: count("live"), label: "Live" },
    { value: count("development"), label: "In development" },
    { value: experiments.length, label: "Lab experiments" },
  ];

  return (
    <>
      <EmberHero
        lines={[titleCase(site.hero.wordOne), titleCase(site.hero.wordTwo)]}
        kicker={`${site.title} · ${site.positioning}`}
        caption={site.hero.caption}
        location={`${site.location} · ${site.timezone}`}
      />
      <EmberStack
        text="I build the product, the system behind it and the intelligence inside it, from the interface down to the database."
        keys={["product", "system", "intelligence", "database"]}
        layers={[
          { name: "Interface", line: "The screens people use: storefronts, dashboards, apps." },
          { name: "System", line: "One backend behind every channel, so they agree on the order and the money." },
          { name: "Data", line: "The records the business runs on, kept in one place." },
          { name: "Intelligence", line: "A model with a narrow job and a schema it cannot step outside." },
        ]}
        shot={{ src: "/shots/ffl-storefront.webp", alt: "The Food For Less storefront: the interface layer of the stack." }}
        channels={["Website", "Mini App", "Kitchen", "Drivers", "Till"]}
        records={["Orders", "Payments", "Deliveries", "Menu"]}
      />
      <EmberOrbit projects={orbit} tiles={tiles} total={projects.length} />
      <EmberExperiments items={experiments} />
      <EmberAbout
        name={site.founder.name}
        role={`${site.founder.role}, ${site.name}`}
        intro={site.about.intro}
        background={site.about.background}
        facts={site.background}
        principles={principles.map((p) => ({ title: p.title, body: p.body.split(". ")[0] + "." }))}
        usage={usage}
        stats={stats}
        available={site.availability.open}
        availability={site.availability.open ? site.availability.label : site.availability.closedLabel}
      />

    </>
  );
}
