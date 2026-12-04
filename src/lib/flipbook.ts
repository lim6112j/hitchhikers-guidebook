import { isLocale, translate, type Locale } from "./i18n";
import type { SceneExchange } from "./scene-qa";

export type Hotspot = {
  label: string;
  x: number;
  y: number;
};

export class GenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GenerationError";
  }
}

export type GenerationRequest = {
  topic: string;
  context?: string[];
  locale?: Locale;
};

export type ValidatedGenerationRequest = GenerationRequest & { locale: Locale };

export type Scene = {
  id: string;
  topic: string;
  title: string;
  caption: string;
  imageUrl: string;
  hotspots: Hotspot[];
  createdAt: number;
  locale?: Locale;
  qa?: SceneExchange[];
};

const MAX_TOPIC_LENGTH = 240;
const MAX_CONTEXT_LENGTH = 5;
const MAX_CONTEXT_ITEMS = 20;
function fallbackHotspot(locale: Locale): Hotspot {
  return {
    label: translate(locale, "fallbackHotspot"),
    x: 50,
    y: 50,
  };
}

export function validateGenerationRequest(input: unknown): ValidatedGenerationRequest {
  if (!input || typeof input !== "object") {
    throw new Error("Enter a topic to explore");
  }

  const body = input as Record<string, unknown>;
  if (typeof body.topic !== "string" || !body.topic.trim()) {
    throw new Error("Enter a topic to explore");
  }

  const topic = body.topic.trim();
  if (topic.length > MAX_TOPIC_LENGTH) {
    throw new Error("Keep your topic under 240 characters");
  }

  if (body.locale !== undefined && !isLocale(body.locale)) {
    throw new Error("Unsupported language");
  }
  const locale = body.locale ?? "en";

  const rawContext = Array.isArray(body.context) ? body.context : [];
  if (rawContext.length > MAX_CONTEXT_ITEMS) {
    throw new Error("Journey context is too long");
  }

  const seen = new Set<string>();
  const context: string[] = [];
  for (const item of rawContext) {
    if (typeof item !== "string") continue;
    if (item.length > MAX_TOPIC_LENGTH) {
      throw new Error("Journey context is too long");
    }
    const normalized = item.trim();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    context.push(normalized);
    if (context.length === MAX_CONTEXT_LENGTH) break;
  }

  return context.length ? { topic, context, locale } : { topic, locale };
}

export function buildImagePrompt(topic: string, context: string[] = []): string {
  const journey = context.length
    ? ` This scene continues this journey: ${context.join(" → ")}.`
    : "";

  return `Create a richly detailed editorial illustration about "${topic}".${journey} Wide 16:9 composition, immersive visual storytelling, cohesive museum-quality palette, clear focal subjects with several distinct details that invite exploration. Leave breathing room around the edges. Minimal style, no words, no letters, no labels, no numbers, no logos, no watermark, no UI.`;
}

export function parseHotspots(content: string, locale: Locale = "en"): Hotspot[] {
  try {
    const cleaned = content
      .trim()
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/, "")
      .trim();
    const parsed = JSON.parse(cleaned) as { hotspots?: unknown };
    if (!Array.isArray(parsed.hotspots)) return [fallbackHotspot(locale)];

    const hotspots = parsed.hotspots
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === "object",
      )
      .map((item) => ({
        label: typeof item.label === "string" ? item.label.trim() : "",
        x: Number(item.x),
        y: Number(item.y),
      }))
      .filter(
        (item) =>
          item.label.length > 0 &&
          item.label.length <= 48 &&
          Number.isFinite(item.x) &&
          Number.isFinite(item.y) &&
          item.x >= 3 &&
          item.x <= 97 &&
          item.y >= 3 &&
          item.y <= 97,
      )
      .slice(0, 6);

    return hotspots.length ? hotspots : [fallbackHotspot(locale)];
  } catch {
    return [fallbackHotspot(locale)];
  }
}

export function extractImageUrl(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    throw new GenerationError("The image provider returned an empty response");
  }

  const data = (payload as { data?: unknown }).data;
  if (!Array.isArray(data) || !data.length) {
    throw new GenerationError("The image provider did not return an image");
  }

  const image = data[0];
  if (!image || typeof image !== "object") {
    throw new GenerationError("The image provider returned an unsupported image");
  }

  const candidate = image as { url?: unknown; b64_json?: unknown };
  if (typeof candidate.url === "string" && candidate.url.startsWith("https://")) {
    return candidate.url;
  }

  if (typeof candidate.b64_json === "string" && candidate.b64_json.length > 0) {
    return `data:image/png;base64,${candidate.b64_json}`;
  }

  throw new GenerationError("The image provider returned an unsupported image");
}

export function isSceneExchange(value: unknown): value is SceneExchange {
  if (!value || typeof value !== "object") return false;
  const exchange = value as Partial<SceneExchange>;
  return (
    typeof exchange.id === "string" &&
    exchange.id.trim().length > 0 &&
    typeof exchange.question === "string" &&
    exchange.question.trim().length > 0 &&
    exchange.question.length <= 300 &&
    typeof exchange.answer === "string" &&
    exchange.answer.trim().length > 0 &&
    exchange.answer.length <= 4_000 &&
    Array.isArray(exchange.followUps) &&
    exchange.followUps.length <= 3 &&
    exchange.followUps.every(
      (item) => typeof item === "string" && item.trim().length > 0 && item.length <= 120,
    ) &&
    typeof exchange.suggestedTopic === "string" &&
    exchange.suggestedTopic.trim().length > 0 &&
    exchange.suggestedTopic.length <= 160 &&
    typeof exchange.createdAt === "number" &&
    Number.isFinite(exchange.createdAt) &&
    isLocale(exchange.locale)
  );
}

export function isScene(value: unknown): value is Scene {
  if (!value || typeof value !== "object") return false;
  const scene = value as Partial<Scene>;
  if (
    typeof scene.id !== "string" ||
    typeof scene.topic !== "string" ||
    typeof scene.title !== "string" ||
    typeof scene.caption !== "string" ||
    typeof scene.imageUrl !== "string" ||
    typeof scene.createdAt !== "number" ||
    !Number.isFinite(scene.createdAt) ||
    !Array.isArray(scene.hotspots) ||
    scene.hotspots.length === 0 ||
    scene.hotspots.length > 6
  ) {
    return false;
  }

  const validImage =
    scene.imageUrl.startsWith("data:image/") ||
    scene.imageUrl.startsWith("https://");
  if (!validImage) return false;

  const validHotspots = scene.hotspots.every((hotspot) => {
    if (!hotspot || typeof hotspot !== "object") return false;
    return (
      typeof hotspot.label === "string" &&
      hotspot.label.length > 0 &&
      hotspot.label.length <= 48 &&
      typeof hotspot.x === "number" &&
      typeof hotspot.y === "number" &&
      Number.isFinite(hotspot.x) &&
      Number.isFinite(hotspot.y) &&
      hotspot.x >= 3 &&
      hotspot.x <= 97 &&
      hotspot.y >= 3 &&
      hotspot.y <= 97
    );
  });

  const validQa =
    scene.qa === undefined ||
    (Array.isArray(scene.qa) && scene.qa.length <= 30 && scene.qa.every(isSceneExchange));

  return validHotspots && validQa;
}
