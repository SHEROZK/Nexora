import type { MetadataRoute } from "next";
import { absoluteUrl, site } from "@/config/site";

/**
 * AI crawlers named explicitly, so their access is a stated choice rather than an inference from "*".
 * Search-engine crawlers such as Bingbot are covered by the "*" rule.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Amazonbot",
  "DuckAssistBot",
  "meta-externalagent",
];

const disallow = ["/api/", "/admin"];

/**
 * With a production domain configured, everything except the API is crawlable, by search engines
 * and AI crawlers alike. Without one (local or preview builds), crawlers are asked to stay out entirely.
 */
export default function robots(): MetadataRoute.Robots {
  if (!site.url) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: AI_CRAWLERS, allow: "/", disallow },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: site.url,
  };
}
