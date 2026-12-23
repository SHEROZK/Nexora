import { absoluteUrl, site, siteUrl, socialProfiles } from "@/config/site";
import { faq } from "@/content/faq";
import { landingPath, landings } from "@/content/landings";
import { projects } from "@/content/projects";
import { services } from "@/content/services";
import { siteTitle } from "@/lib/seo";

/**
 * /llms.txt: a compact Markdown description of Nexora for language models, built from the same
 * config and content the site renders so URLs and text stay in sync. It reads no request data,
 * so it is prerendered at build.
 */

/** Page descriptions, copied from each page's `const description` (importing the pages would pull in React). */
const pages = [
  { name: "Home", url: `${siteUrl}/`, description: siteTitle },
  {
    name: "Work",
    url: absoluteUrl("/work"),
    description: "Products, AI systems and client websites by Nexora, each labelled as live, in development or experimental.",
  },
  {
    name: "Services",
    url: absoluteUrl("/services"),
    description:
      "Websites, CRM, restaurant systems, business automation and custom software for small businesses in Dubai, each tied to a project you can check.",
  },
  ...landings.map((landing) => ({ name: landing.title, url: absoluteUrl(landingPath(landing.slug)), description: landing.description })),
  {
    name: "UAE e-invoicing",
    url: absoluteUrl("/e-invoicing"),
    description:
      "Technical e-invoicing implementation for UAE businesses: readiness checks, invoice-data cleanup and connecting your existing accounting system to the accredited service provider you choose.",
  },
  {
    name: "About",
    url: absoluteUrl("/about"),
    description: "How Nexora approaches product engineering, full-stack architecture and AI integration, and the skills behind it.",
  },
  {
    name: "Experiments",
    url: absoluteUrl("/experiments"),
    description: "Working models of real systems that run in the browser, plus an archive of local AI tools and measurements.",
  },
  {
    name: "Contact",
    url: absoluteUrl("/contact"),
    description: "Start a project or a conversation with Nexora: product builds, AI features and engineering work.",
  },
  { name: "Privacy", url: absoluteUrl("/privacy"), description: "what the site collects and why" },
];

/** Keeps each entry on one line, whatever line breaks the stored text carries. */
function oneLine(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function list(lines: string[]) {
  return lines.join("\n");
}

/** Each section is one string; they are joined by blank lines. Further sections (an FAQ) append here. */
function buildSections(): string[] {
  return [
    `# ${site.name}\n> ${site.description}`,
    `${site.name} is run by ${site.founder.name} (${site.founder.role}), based in ${site.location} and working in ${site.timezone}. Work is remote by default. Contact: email ${site.email}, or WhatsApp via ${absoluteUrl("/contact")}.`,
    `## Pages\n${list(pages.map((page) => `- [${page.name}](${page.url}): ${page.description}`))}`,
    `## Services\n${list(
      services.map((service) => `- [${service.title}](${absoluteUrl(`/services#${service.id}`)}): ${oneLine(service.problem)}`),
    )}`,
    `## Work\n${list(
      projects.map(
        (project) =>
          `- [${oneLine(project.title)}](${absoluteUrl(`/work/${project.slug}`)}) — ${oneLine(project.category)}. ${oneLine(project.summary)} Status: ${project.status.label}.`,
      ),
    )}`,
    // With no profiles configured the section is left out rather than emitted as an empty heading.
    ...(socialProfiles.length > 0 ? [`## Elsewhere\n${list(socialProfiles.map((profile) => `- [${profile.label}](${profile.href})`))}`] : []),
    `## FAQ\n${faq.map((item) => `### ${item.question}\n${oneLine(item.answer)}`).join("\n\n")}`,
  ];
}

export function GET() {
  const text = `${buildSections().join("\n\n")}\n`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
