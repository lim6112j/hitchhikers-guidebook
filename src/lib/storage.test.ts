import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { clearJourney, loadJourney, saveJourney } from "./storage";
import type { Journey } from "./journey";

const journey: Journey = {
  id: "journey-1",
  title: "Oceans",
  activeIndex: 0,
  updatedAt: 1,
  scenes: [
    {
      id: "scene-1",
      topic: "Oceans",
      title: "The blue planet",
      caption: "An ocean world.",
      imageUrl: "data:image/png;base64,aW1hZ2U=",
      hotspots: [{ label: "Coral", x: 50, y: 50 }],
      createdAt: 1,
    },
  ],
};

describe("storage", () => {
  beforeEach(async () => {
    await clearJourney();
  });

  it("persists and restores the current journey", async () => {
    await saveJourney(journey);
    expect(await loadJourney()).toEqual(journey);
  });

  it("returns null when no journey exists", async () => {
    expect(await loadJourney()).toBeNull();
  });

  it("clears the saved journey", async () => {
    await saveJourney(journey);
    await clearJourney();
    expect(await loadJourney()).toBeNull();
  });

  it("rejects corrupted persisted records", async () => {
    await saveJourney({ ...journey, scenes: [], activeIndex: 0 });
    expect(await loadJourney()).toBeNull();
  });

  it("reports persistence failures instead of silently swallowing them", async () => {
    const original = indexedDB.open;
    indexedDB.open = (() => { throw new Error("storage blocked"); }) as typeof indexedDB.open;
    try {
      expect(await saveJourney(journey)).toBe(false);
      expect(await clearJourney()).toBe(false);
    } finally {
      indexedDB.open = original;
    }
  });
});
