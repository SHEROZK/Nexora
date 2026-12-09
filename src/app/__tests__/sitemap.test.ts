import { describe, expect, it } from "vitest";
import { siteUrl } from "../../config/site";
import { projects } from "../../content/projects";
import sitemap from "../sitemap";

const urls = sitemap().map((entry) => entry.url);

describe("sitemap", () => {
  it.each(["/", "/work", "/services", "/e-invoicing", "/about", "/experiments", "/contact", "/privacy"])("lists %s", (path) => {
    expect(urls).toContain(`${siteUrl}${path}`);
  });

  it("lists one entry per project", () => {
    for (const project of projects) {
      expect(urls.filter((url) => url === `${siteUrl}/work/${project.slug}`)).toHaveLength(1);
    }
  });

  it("has no duplicate addresses", () => {
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("uses the site address everywhere", () => {
    for (const url of urls) expect(url.startsWith(siteUrl)).toBe(true);
  });

  it("leaves out the admin and the API", () => {
    for (const url of urls) {
      expect(url).not.toContain("/admin");
      expect(url).not.toContain("/api/");
    }
  });
});
