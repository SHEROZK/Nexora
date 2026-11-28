import type { Metadata } from "next";
import { pageMetadata, workSchema } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { groupLabels, projects, type ProjectGroup } from "@/content/projects";
import { emberPath } from "@/components/ember/routes";
import { WorkIndex, type WorkCard } from "@/components/ember/work/WorkIndex";
import "./work.css";

const description =
  "Products, AI systems and client websites by Nexora, each labelled as live, in development or experimental.";

export const metadata: Metadata = pageMetadata({ title: "Work: products, AI systems and client websites", description, path: "/work" });

/** Short names for the filter; the full ones stay in groupLabels for headings elsewhere. */
const SHORT: Record<ProjectGroup, string> = {
  product: "Products",
  ai: "AI",
  website: "Websites",
  marketing: "Marketing",
};

export default function WorkPage() {
  const cards: WorkCard[] = projects.map((p) => ({
    slug: p.slug,
    href: emberPath(`/work/${p.slug}`),
    title: p.title,
    category: p.category,
    summary: p.summary,
    year: p.year,
    group: p.group,
    status: { kind: p.status.kind, label: p.status.label },
    image: p.images[0] ? { src: p.images[0].src, alt: p.images[0].alt } : null,
  }));

  // Only the groups that have projects, in the order groupLabels lists them.
  const groups = [
    { id: "all", label: "All", count: projects.length },
    ...(Object.keys(groupLabels) as ProjectGroup[])
      .map((id) => ({ id, label: SHORT[id], count: projects.filter((p) => p.group === id).length }))
      .filter((g) => g.count > 0),
  ];

  return (
    <>
      <JsonLd data={workSchema(projects, description)} />
      <div className="ew-palette">
        <WorkIndex
          title="Work"
          intro="Products, AI pipelines and client websites, each described as it is: what is live, what is still being built, and what is an experiment."
          cards={cards}
          groups={groups}
        />
      </div>
    </>
  );
}
