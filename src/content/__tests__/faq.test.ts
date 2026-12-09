import { describe, expect, it } from "vitest";
import { siteUrl } from "../../config/site";
import { faqSchema } from "../../lib/seo";
import { faq } from "../faq";
import { services } from "../services";

describe("faq content", () => {
  it("has the eight agreed questions, in order", () => {
    expect(faq).toHaveLength(8);
    expect(faq.map((item) => item.id)).toEqual(["what", "who", "where", "services", "pricing", "stack", "einvoicing", "start"]);
  });

  it("phrases every question as a question", () => {
    for (const item of faq) expect(item.question.endsWith("?")).toBe(true);
  });

  it("keeps every answer plain and short", () => {
    for (const item of faq) {
      expect(item.answer.trim()).not.toBe("");
      expect(item.answer.length).toBeLessThanOrEqual(600);
      expect(item.answer).not.toContain("<");
      expect(item.answer).not.toContain("#");
    }
  });

  it("names every service in the services answer", () => {
    expect(services).toHaveLength(6);
    const answer = faq.find((item) => item.id === "services")?.answer.toLowerCase() ?? "";
    for (const service of services) expect(answer, service.title).toContain(service.title.toLowerCase());
  });
});

describe("faq schema", () => {
  const schema = faqSchema(faq);

  it("is a FAQPage with an id on the site", () => {
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema["@id"].startsWith(siteUrl)).toBe(true);
  });

  it("carries every question and answer unchanged", () => {
    expect(schema.mainEntity).toHaveLength(8);
    schema.mainEntity.forEach((entry, i) => {
      expect(entry["@type"]).toBe("Question");
      expect(entry.name).toBe(faq[i].question);
      expect(entry.acceptedAnswer.text).toBe(faq[i].answer);
    });
  });
});
