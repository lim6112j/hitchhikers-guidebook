import { describe, expect, it } from "vitest";
import { addSceneExchange, appendScene, journeyContext, moveTo, parseJourney } from "./journey";
import type { Scene } from "./flipbook";

function scene(topic: string): Scene {
  return {
    id: topic,
    topic,
    title: topic,
    caption: topic,
    imageUrl: "data:image/png;base64,aW1hZ2U=",
    hotspots: [{ label: "Explore", x: 50, y: 50 }],
    createdAt: 1,
  };
}

describe("journey", () => {
  it("starts a journey with the first scene", () => {
    const journey = appendScene(null, scene("Oceans"));
    expect(journey.scenes.map((item) => item.topic)).toEqual(["Oceans"]);
    expect(journey.activeIndex).toBe(0);
  });

  it("branches from the active scene and discards the old forward path", () => {
    const initial = appendScene(null, scene("Oceans"));
    const second = appendScene(initial, scene("Coral"));
    const third = appendScene(second, scene("Reefs"));
    const branched = appendScene({ ...third, activeIndex: 1 }, scene("Tides"));

    expect(branched.scenes.map((item) => item.topic)).toEqual([
      "Oceans",
      "Coral",
      "Tides",
    ]);
    expect(branched.activeIndex).toBe(2);
  });

  it("keeps context to the active scene only", () => {
    const initial = appendScene(null, scene("Oceans"));
    const second = appendScene(initial, scene("Coral"));
    const third = appendScene(second, scene("Reefs"));

    expect(journeyContext({ ...third, activeIndex: 1 })).toEqual(["Oceans", "Coral"]);
  });

  it("moves within bounds without mutating the journey", () => {
    const initial = appendScene(null, scene("Oceans"));
    const second = appendScene(initial, scene("Coral"));
    const previous = moveTo(second, 0);

    expect(previous.activeIndex).toBe(0);
    expect(second.activeIndex).toBe(1);
    expect(moveTo(second, -1)).toBe(second);
    expect(moveTo(second, 9)).toBe(second);
  });

  it("validates persisted journey shapes", () => {
    const valid = appendScene(null, scene("Oceans"));
    expect(parseJourney(valid)).toEqual(valid);
    expect(parseJourney({ ...valid, scenes: [] })).toBeNull();
    expect(parseJourney({ ...valid, activeIndex: 4 })).toBeNull();
    expect(parseJourney({ ...valid, scenes: [{ ...scene("Oceans"), hotspots: null }] })).toBeNull();
    expect(parseJourney(null)).toBeNull();
  });

  it("appends a Q&A exchange to the matching scene only", () => {
    const initial = appendScene(null, scene("Oceans"));
    const second = appendScene(initial, scene("Coral"));
    const exchange = {
      id: "qa-1",
      question: "Why blue?",
      answer: "Light scatters.",
      followUps: ["Why not violet?"],
      suggestedTopic: "Scattering",
      createdAt: 2,
      locale: "en" as const,
    };
    const updated = addSceneExchange(second, "Oceans", exchange);

    expect(updated.scenes[0].qa).toEqual([exchange]);
    expect(updated.scenes[1].qa).toBeUndefined();
    expect(second.scenes[0].qa).toBeUndefined();
  });
});
