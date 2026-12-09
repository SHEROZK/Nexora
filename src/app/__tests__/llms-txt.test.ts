import { beforeAll, describe, expect, it } from "vitest";
import { siteUrl, socialProfiles } from "../../config/site";
import { faq } from "../../content/faq";
import { projects } from "../../content/projects";
import { services } from "../../content/services";
import { GET } from "../llms.txt/route";

let res: Response;
let body: string;

beforeAll(async () => {
  res = GET();
  body = await res.clone().text();
});

/** The text between a "## heading" and the next "## " heading. */
function section(heading: string) {
  const start = body.indexOf(`## ${heading}\n`);
  expect(start).toBeGreaterThanOrEqual(0);
  const next = body.indexOf("\n## ", start + 1);
  return body.slice(start, next === -1 ? undefined : next);
}

describe("llms.txt", () => {
  it("is plain text with a 200 status", () => {
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^text\/plain/);
  });

  it("starts with the name and has every section", () => {
    expect(body.startsWith("# Nexora")).toBe(true);
    for (const heading of ["## Pages", "## Services", "## Work", "## FAQ"]) expect(body).toContain(heading);
  });

  it("has an Elsewhere section only when social profiles exist, as links", () => {
    if (socialProfiles.length === 0) {
      expect(body).not.toContain("## Elsewhere");
      return;
    }
    for (const profile of socialProfiles) expect(section("Elsewhere")).toContain(`- [${profile.label}](${profile.href})`);
  });

  it("links each service to its anchor on the services page", () => {
    for (const service of services) expect(body).toContain(`- [${service.title}](${siteUrl}/services#${service.id}): `);
  });

  it("names every service, project and question", () => {
    for (const service of services) expect(body).toContain(service.title);
    for (const project of projects) {
      expect(body).toContain(project.title);
      expect(body).toContain(`${siteUrl}/work/${project.slug}`);
    }
    for (const item of faq) expect(body).toContain(item.question);
  });

  it("links only to the site itself in Pages and Work", () => {
    for (const heading of ["Pages", "Work"]) {
      const urls = section(heading).match(/https?:\/\/[^\s)]+/g) ?? [];
      expect(urls.length).toBeGreaterThan(0);
      for (const url of urls) expect(url.startsWith(siteUrl)).toBe(true);
    }
  });
});
