import { existsSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { serviceLinks } from "../../components/ember/routes";
import { siteUrl } from "../../config/site";
import { faqSchema, landingSchema } from "../../lib/seo";
import sitemap from "../../app/sitemap";
import { landingPath, landings } from "../landings";

describe("service pages", () => {
  it.each(landings.map((l) => [l.slug, l] as const))("%s fits a search result and has evidence", (_, landing) => {
    expect(`${landing.title} — Nexora`.length).toBeLessThanOrEqual(60);
    expect(landing.description.length).toBeLessThanOrEqual(160);
    expect(landing.evidence.length).toBeGreaterThan(0);
    for (const item of landing.faq) expect(item.question.endsWith("?")).toBe(true);
    for (const row of landing.market) expect(row.source.href).toMatch(/^https:\/\//);
  });

  it("has unique titles, descriptions and addresses", () => {
    for (const key of ["slug", "title", "description"] as const) expect(new Set(landings.map((l) => l[key])).size).toBe(landings.length);
  });

  it("has a page file, and is in the sitemap and the footer", () => {
    const urls = sitemap().map((entry) => entry.url);
    const paths = landings.map((l) => landingPath(l.slug));
    for (const path of paths) {
      expect(urls).toContain(`${siteUrl}${path}`);
      expect(existsSync(`src/app/(site)${path}/page.tsx`)).toBe(true);
    }
    expect(serviceLinks.map((l) => l.href)).toEqual(paths);
  });

  it("describes each page at its own address", () => {
    for (const landing of landings) {
      const url = `${siteUrl}${landingPath(landing.slug)}`;
      expect(landingSchema(landing).mainEntity.url).toBe(url);
      expect(faqSchema(landing.faq, landingPath(landing.slug))["@id"]).toBe(`${url}#faq`);
    }
  });
});

describe("site address", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("drops www, which the host redirects, but leaves other hosts alone", async () => {
    for (const [given, expected] of [
      ["https://www.nexoratechnology.me/", "https://nexoratechnology.me"],
      ["www.nexoratechnology.me", "https://nexoratechnology.me"],
      ["https://preview.example.com", "https://preview.example.com"],
    ]) {
      vi.stubEnv("NEXT_PUBLIC_SITE_URL", given);
      vi.resetModules();
      expect((await import("../../config/site")).siteUrl).toBe(expected);
    }
  });
});
