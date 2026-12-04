import { isScene, type Scene } from "./flipbook";
import type { SceneExchange } from "./scene-qa";

export type Journey = {
  id: string;
  title: string;
  scenes: Scene[];
  activeIndex: number;
  updatedAt: number;
};

export function parseJourney(value: unknown): Journey | null {
  if (!value || typeof value !== "object") return null;
  const journey = value as Partial<Journey>;
  if (
    typeof journey.id !== "string" ||
    typeof journey.title !== "string" ||
    typeof journey.updatedAt !== "number" ||
    !Number.isFinite(journey.updatedAt) ||
    !Array.isArray(journey.scenes) ||
    journey.scenes.length === 0 ||
    journey.scenes.length > 100 ||
    !journey.scenes.every(isScene) ||
    typeof journey.activeIndex !== "number" ||
    !Number.isInteger(journey.activeIndex) ||
    journey.activeIndex < 0 ||
    journey.activeIndex >= journey.scenes.length
  ) {
    return null;
  }
  return journey as Journey;
}

export function appendScene(journey: Journey | null, scene: Scene): Journey {
  if (!journey) {
    return {
      id: crypto.randomUUID(),
      title: scene.title,
      scenes: [scene],
      activeIndex: 0,
      updatedAt: Date.now(),
    };
  }

  const scenes = [...journey.scenes.slice(0, journey.activeIndex + 1), scene];
  return {
    ...journey,
    scenes,
    activeIndex: scenes.length - 1,
    updatedAt: Date.now(),
  };
}

export function addSceneExchange(
  journey: Journey,
  sceneId: string,
  exchange: SceneExchange,
): Journey {
  let changed = false;
  const scenes = journey.scenes.map((scene) => {
    if (scene.id !== sceneId) return scene;
    changed = true;
    return {
      ...scene,
      qa: [...(scene.qa ?? []), exchange].slice(-30),
    };
  });

  return changed ? { ...journey, scenes, updatedAt: Date.now() } : journey;
}

export function journeyContext(journey: Journey | null): string[] {
  if (!journey) return [];
  return journey.scenes
    .slice(0, journey.activeIndex + 1)
    .map((scene) => scene.topic);
}

export function moveTo(journey: Journey, index: number): Journey {
  if (index < 0 || index >= journey.scenes.length || index === journey.activeIndex) {
    return journey;
  }
  return { ...journey, activeIndex: index, updatedAt: Date.now() };
}
