import { describe, expect, it } from "vitest";
import { gaSnippet, measurementId } from "../googleAnalytics";

describe("google analytics", () => {
  it("turns on only for a GA4 measurement ID", () => {
    expect(measurementId(" g-abc123def4 ")).toBe("G-ABC123DEF4");
    for (const value of [undefined, "", "UA-12345-1", "GTM-ABC123", "G-1');alert(1"]) expect(measurementId(value)).toBeNull();
  });

  it("keeps ad features off, as the privacy page says", () => {
    expect(gaSnippet("G-TEST")).toContain("allow_google_signals:false");
    expect(gaSnippet("G-TEST")).toContain("allow_ad_personalization_signals:false");
  });
});
