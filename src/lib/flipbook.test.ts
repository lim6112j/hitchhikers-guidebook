import { describe, expect, it } from "vitest";
import {
  buildImagePrompt,
  extractImageUrl,
  isScene,
  parseHotspots,
  validateGenerationRequest,
} from "./flipbook";

describe("validateGenerationRequest", () => {
  it("accepts a concise topic and optional journey context", () => {
    expect(
      validateGenerationRequest({ topic: "Why is the sky blue?", context: ["Atmosphere"] }),
    ).toEqual({ topic: "Why is the sky blue?", context: ["Atmosphere"], locale: "en" });
  });

  it("rejects empty and oversized topics", () => {
    expect(() => validateGenerationRequest({ topic: "  " })).toThrow(
      "Enter a topic to explore",
    );
    expect(() => validateGenerationRequest({ topic: "x".repeat(241) })).toThrow(
      "Keep your topic under 240 characters",
    );
  });

  it("normalizes context and caps journey length", () => {
    const result = validateGenerationRequest({
      topic: "  Ocean life  ",
      context: [" Ocean ", "Ocean", "Coral", "Reef", "Fish", "Water", "Tides"],
    });
    expect(result.topic).toBe("Ocean life");
    expect(result.context).toEqual(["Ocean", "Coral", "Reef", "Fish", "Water"]);
    expect(result.locale).toBe("en");
  });

  it("accepts Korean and rejects unsupported locales", () => {
    expect(validateGenerationRequest({ topic: "바다", locale: "ko" }).locale).toBe("ko");
    expect(() => validateGenerationRequest({ topic: "Sea", locale: "fr" })).toThrow(
      "Unsupported language",
    );
  });

  it("rejects oversized context arrays and context entries", () => {
    expect(() =>
      validateGenerationRequest({ topic: "Ocean", context: Array(25).fill("Reef") }),
    ).toThrow("Journey context is too long");
    expect(() =>
      validateGenerationRequest({ topic: "Ocean", context: ["x".repeat(241)] }),
    ).toThrow("Journey context is too long");
  });
});

describe("buildImagePrompt", () => {
  it("builds a text-light scene prompt with journey context", () => {
    const prompt = buildImagePrompt("Coral reefs", ["Ocean life", "Tropical seas"]);
    expect(prompt).toContain("Coral reefs");
    expect(prompt).toContain("Ocean life → Tropical seas");
    expect(prompt).toContain("16:9");
    expect(prompt).toContain("no words");
  });
});

describe("parseHotspots", () => {
  it("parses fenced JSON and keeps only valid in-bounds hotspots", () => {
    const result = parseHotspots(
      '```json\n{"hotspots":[{"label":"The sun","x":25,"y":30},{"label":"Bad","x":120,"y":-4},{"label":"Clouds","x":72.5,"y":61}]}\n```',
    );
    expect(result).toEqual([
      { label: "The sun", x: 25, y: 30 },
      { label: "Clouds", x: 72.5, y: 61 },
    ]);
  });

  it("returns a fallback hotspot for malformed model output", () => {
    expect(parseHotspots("not json")).toEqual([
      { label: "Explore this scene", x: 50, y: 50 },
    ]);
  });
});

describe("extractImageUrl", () => {
  it("rejects null image entries with a safe error", () => {
    expect(() => extractImageUrl({ data: [null] })).toThrow(
      "The image provider returned an unsupported image",
    );
  });
});

describe("isScene", () => {
  it("accepts complete scenes and rejects malformed stored data", () => {
    const scene = {
      id: "scene-1",
      topic: "Oceans",
      title: "Oceans",
      caption: "An ocean world.",
      imageUrl: "data:image/png;base64,aW1hZ2U=",
      hotspots: [{ label: "Coral", x: 50, y: 50 }],
      createdAt: 1,
    };
    expect(isScene(scene)).toBe(true);
    expect(isScene({ ...scene, hotspots: [{ label: "Bad", x: 200, y: 10 }] })).toBe(false);
    expect(isScene({ ...scene, imageUrl: "javascript:alert(1)" })).toBe(false);
    expect(isScene({
      ...scene,
      qa: [{
        id: "qa-1",
        question: "Why blue?",
        answer: "Short wavelengths scatter more.",
        followUps: ["Why not violet?"],
        suggestedTopic: "Light scattering",
        createdAt: 1,
        locale: "en",
      }],
    })).toBe(true);
    expect(isScene({
      ...scene,
      qa: [{ id: "qa-1", question: "Why blue?", answer: "", followUps: [], suggestedTopic: "", createdAt: 1, locale: "en" }],
    })).toBe(false);
    expect(isScene({
      ...scene,
      qa: [{ id: " ", question: "Why blue?", answer: "Blue light scatters.", followUps: [], suggestedTopic: "Scattering", createdAt: 1, locale: "en" }],
    })).toBe(false);
    expect(isScene({
      ...scene,
      qa: [{ id: "qa-1", question: "   ", answer: "Blue light scatters.", followUps: [], suggestedTopic: "Scattering", createdAt: 1, locale: "en" }],
    })).toBe(false);
  });
});
