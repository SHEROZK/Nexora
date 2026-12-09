import { describe, expect, it } from "vitest";
import { projects } from "../../content/projects";
import { services } from "../../content/services";
import { siteUrl, socialProfiles } from "../../config/site";
import { ORG_ID, PERSON_ID, breadcrumbSchema, pageMetadata, profilePageSchema, projectSchema, servicesSchema, siteSchema, siteTitle, workSchema } from "../seo";

describe("page metadata", () => {
  const meta = pageMetadata({ title: "About: how I build", description: "A description.", path: "/about" });

  it("gives the page, Open Graph and Twitter the same title and description", () => {
    expect(meta.title).toBe("About: how I build");
    expect(meta.openGraph).toMatchObject({ title: "About: how I build", description: "A description." });
    expect(meta.twitter).toMatchObject({ title: "About: how I build", description: "A description." });
  });

  it("points the canonical address and the shared link at the page itself, not the home page", () => {
    expect(meta.alternates?.canonical).toBe("/about");
    expect(meta.openGraph?.url).toBe("/about");
  });

  it("keeps the home page title short enough to show whole in search results", () => {
    expect(siteTitle.length).toBeLessThanOrEqual(60);
  });
});

describe("structured data", () => {
  it("describes Nexora once and refers to that description from the site", () => {
    const [organization, website] = siteSchema(services)["@graph"];
    expect(organization["@type"]).toEqual(["Organization", "ProfessionalService"]);
    expect(organization.name).toBe("Nexora");
    expect(website.publisher).toEqual({ "@id": organization["@id"] });
    expect(organization.knowsAbout).toHaveLength(services.length);
  });

  it("uses absolute addresses everywhere", () => {
    const blobs = [
      siteSchema(services),
      workSchema(projects, "d"),
      servicesSchema(services, "d"),
      breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Work", path: "/work" }]),
      ...projects.map(projectSchema),
    ];
    for (const blob of blobs) {
      const addresses = JSON.stringify(blob).match(/"(?:url|item|@id|image)":"[^"]*"/g) ?? [];
      for (const address of addresses) expect(address).toContain(siteUrl);
    }
  });

  it("lists every project on the work page, in display order", () => {
    const items = workSchema(projects, "d").mainEntity.itemListElement;
    expect(items.map((item) => item.name)).toEqual(projects.map((project) => project.title));
    expect(items.map((item) => item.position)).toEqual(projects.map((_, i) => i + 1));
  });

  it("only states a creation date when the project gives one plain year", () => {
    for (const project of projects) {
      const schema = projectSchema(project) as { dateCreated?: string };
      if (schema.dateCreated) expect(schema.dateCreated).toMatch(/^\d{4}$/);
    }
  });

  it("numbers a breadcrumb trail from one", () => {
    const trail = breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Work", path: "/work" }, { name: "X", path: "/work/x" }]);
    expect(trail.itemListElement.map((step) => step.position)).toEqual([1, 2, 3]);
    expect(trail.itemListElement[2].item).toBe(`${siteUrl}/work/x`);
  });
});

describe("founder and organisation", () => {
  interface Node {
    "@type": string | string[];
    name: string;
    url: string;
    image: string;
    sameAs: string[];
    founder: { "@id": string };
    worksFor: { "@id": string };
    contactPoint: { email: unknown; telephone: unknown }[];
  }
  const graph = siteSchema(services)["@graph"];
  const organization = graph[0] as unknown as Node;
  const person = graph[2] as unknown as Node;

  it("describes the organisation, the site and the founder", () => {
    expect(graph).toHaveLength(3);
    expect(organization["@type"]).toEqual(["Organization", "ProfessionalService"]);
    expect(organization.founder).toEqual({ "@id": PERSON_ID });
    expect(organization.sameAs).toEqual(socialProfiles.map((p) => p.href));
    expect(organization.sameAs).toContain("https://www.linkedin.com/company/145474514/");
    expect(organization.sameAs.some((href) => href.includes("github"))).toBe(false);
    expect(typeof organization.contactPoint[0].email).toBe("string");
    expect(typeof organization.contactPoint[0].telephone).toBe("string");
  });

  it("describes the founder as a person who works for Nexora", () => {
    expect(person["@type"]).toBe("Person");
    expect(person.name).toBe("Sheroze Khan");
    expect(person.worksFor).toEqual({ "@id": ORG_ID });
    expect(person.url.startsWith(siteUrl)).toBe(true);
    expect(person.image.startsWith(siteUrl)).toBe(true);
    expect(person).not.toHaveProperty("sameAs");
  });

  it("makes the founder the subject of the about page", () => {
    expect(profilePageSchema("d").mainEntity).toEqual({ "@id": PERSON_ID });
  });
});
