import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function loadRobots(url: string) {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", url);
  vi.resetModules();
  const { default: robots } = await import("../robots");
  return robots();
}

describe("robots with a site URL", () => {
  it("has a general rule and a rule naming the AI crawlers", async () => {
    const result = await loadRobots("https://nexoratechnology.me");
    const rules = result.rules as { userAgent: string | string[]; disallow: string[] }[];
    expect(Array.isArray(rules)).toBe(true);
    expect(rules).toHaveLength(2);
    expect(rules[0].userAgent).toBe("*");
    expect(Array.isArray(rules[1].userAgent)).toBe(true);
    expect(rules[1].userAgent).toEqual(expect.arrayContaining(["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]));
    expect(rules[1].userAgent).not.toContain("Bingbot");
  });

  it("keeps the API and admin away from every crawler", async () => {
    const result = await loadRobots("https://nexoratechnology.me");
    const rules = result.rules as { disallow: string[] }[];
    for (const rule of rules) expect(rule.disallow).toEqual(expect.arrayContaining(["/api/", "/admin"]));
  });

  it("points at the sitemap and host on the configured domain", async () => {
    const result = await loadRobots("https://nexoratechnology.me");
    expect(result.sitemap).toBe("https://nexoratechnology.me/sitemap.xml");
    expect(result.host).toBe("https://nexoratechnology.me");
  });
});

describe("robots without a site URL", () => {
  it("asks all crawlers to stay out and names no sitemap", async () => {
    const result = await loadRobots("");
    expect(result.rules).toEqual({ userAgent: "*", disallow: "/" });
    expect(result.sitemap).toBeUndefined();
  });
});
