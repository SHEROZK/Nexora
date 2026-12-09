import { describe, expect, it } from "vitest";
import { projects, withImageText } from "../projects";

const filled = (text: string) => text.trim() !== "";

describe("project images", () => {
  it("gives every image alt text and a caption", () => {
    for (const project of projects) {
      for (const image of project.images) {
        expect(filled(image.alt), `${project.slug} alt`).toBe(true);
        expect(filled(image.caption), `${project.slug} caption`).toBe(true);
      }
    }
  });

  it("gives every phone screenshot alt text and a caption", () => {
    for (const project of projects) {
      if (!project.mobile) continue;
      expect(filled(project.mobile.alt), `${project.slug} mobile alt`).toBe(true);
      expect(filled(project.mobile.caption), `${project.slug} mobile caption`).toBe(true);
    }
  });
});

describe("withImageText", () => {
  const base = projects.find((project) => project.images.length > 0) ?? projects[0];

  it("fills an empty alt and caption from the title", () => {
    const fake = { ...base, images: [{ ...base.images[0], alt: "", caption: "" }], mobile: undefined };
    const [image] = withImageText(fake).images;
    expect(image.alt).toBe(`${base.title}: screenshot 1`);
    expect(image.caption).toBe(`Screenshot 1 of ${base.title}.`);
  });

  it("returns a project that already has its text unchanged", () => {
    const complete = { ...base, images: [{ ...base.images[0], alt: "A real alt", caption: "A real caption." }] };
    expect(withImageText(complete)).toEqual(complete);
  });

  it("fills an empty phone alt and caption, and leaves filled images unchanged", () => {
    const image = { ...base.images[0], alt: "A real alt", caption: "A real caption." };
    const fake = { ...base, images: [image], mobile: { ...base.images[0], alt: "", caption: "" } };
    const result = withImageText(fake);
    expect(result.mobile?.alt).toBe(`${base.title} on a phone`);
    expect(result.mobile?.caption).toBe(`${base.title} at phone width.`);
    expect(result.images).toEqual([image]);
  });
});
