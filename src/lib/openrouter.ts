import {
  buildImagePrompt,
  extractImageUrl,
  GenerationError,
  parseHotspots,
  validateGenerationRequest,
  type GenerationRequest,
  type ValidatedGenerationRequest,
  type Scene,
} from "./flipbook";
import { translate } from "./i18n";
import {
  buildSceneQAPrompt,
  parseSceneAnswer,
  validateAskRequest,
  type AskRequest,
  type SceneExchange,
} from "./scene-qa";

type OpenRouterOptions = {
  apiKey: string;
  fetchImpl?: typeof fetch;
  imageModel?: string;
  textModel?: string;
};

type SceneMetadata = {
  title?: unknown;
  caption?: unknown;
  hotspots?: unknown;
};

const OPENROUTER_URL = "https://openrouter.ai/api/v1";

function providerError(status: number, service: "image" | "question" = "image"): GenerationError {
  if (status === 429) {
    return new GenerationError(
      service === "question"
        ? "The question service is busy. Please try again shortly."
        : "The image provider is busy. Please try again shortly.",
    );
  }
  if (status === 401 || status === 403) {
    return new GenerationError("OpenRouter rejected the API key. Check your server configuration.");
  }
  if (status >= 500) {
    return new GenerationError(
      service === "question"
        ? "The question service is temporarily unavailable. Please try again."
        : "The image provider is temporarily unavailable. Please try again.",
    );
  }
  return new GenerationError(
    service === "question"
      ? "The question service could not complete this request. Please try again."
      : "The image provider could not complete this request. Try a different topic.",
  );
}

async function requestJson(
  url: string,
  apiKey: string,
  body: unknown,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  service: "image" | "question" = "image",
): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) throw providerError(response.status, service);
    try {
      return await response.json();
    } catch {
      throw new GenerationError(
        service === "question"
          ? "The question service returned an invalid response."
          : "The image provider returned an invalid response.",
      );
    }
  } catch (error) {
    if (error instanceof GenerationError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new GenerationError("Generation took too long. Please try again.");
    }
    if (error instanceof TypeError) {
      throw new GenerationError("Could not reach OpenRouter. Check your connection and try again.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function metadataPrompt(request: ValidatedGenerationRequest): string {
  const context = request.context?.length
    ? ` Previous journey topics: ${request.context.join(", ")}.`
    : "";
  const language = request.locale === "ko" ? "Korean" : "English";

  return `You design interactive visual explorations. Topic: "${request.topic}".${context}
Write the title, caption, and every hotspot label in natural ${language}. Keep proper nouns recognizable.
Return ONLY compact JSON with this exact shape:
{"title":"short editorial title","caption":"one vivid sentence under 24 words","hotspots":[{"label":"specific thing to explore","x":35,"y":42}]}
Provide 4 to 6 hotspots. Coordinates are percentages (0-100) pointing to concrete subjects in the illustration, distributed around the image. Labels must be 2-6 words and open a fascinating related topic.`;
}

function extractMessageContent(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || !choices.length) return "";
  const message = (choices[0] as { message?: { content?: unknown } }).message;
  return typeof message?.content === "string" ? message.content : "";
}

function extractMetadata(payload: unknown): { content: string; raw: SceneMetadata } {
  const content = extractMessageContent(payload);
  if (!content) return { content: "", raw: {} };
  try {
    const cleaned = content
      .trim()
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/, "")
      .trim();
    return { content: cleaned || content, raw: JSON.parse(cleaned) as SceneMetadata };
  } catch {
    return { content, raw: {} };
  }
}

async function ensureInlineImage(imageUrl: string, fetchImpl: typeof fetch): Promise<string> {
  if (imageUrl.startsWith("data:image/")) return imageUrl;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetchImpl(imageUrl, { signal: controller.signal });
    if (!response.ok) {
      throw new GenerationError("The generated image could not be downloaded.");
    }
    const contentType = response.headers.get("content-type") ?? "image/png";
    if (!contentType.startsWith("image/")) {
      throw new GenerationError("The image provider returned an unsupported image.");
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length === 0 || bytes.length > 8 * 1024 * 1024) {
      throw new GenerationError("The generated image could not be downloaded.");
    }
    return `data:${contentType};base64,${bytes.toString("base64")}`;
  } catch (error) {
    if (error instanceof GenerationError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new GenerationError("The generated image could not be downloaded.");
    }
    throw new GenerationError("The generated image could not be downloaded.");
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateScene(
  input: GenerationRequest,
  options: OpenRouterOptions,
): Promise<Scene> {
  const request = validateGenerationRequest(input);
  if (!options.apiKey) {
    throw new GenerationError("OpenRouter is not configured. Add OPENROUTER_API_KEY to your environment.");
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const imageModel = options.imageModel ?? process.env.OPENROUTER_IMAGE_MODEL ?? "google/gemini-2.5-flash-image";
  const textModel = options.textModel ?? process.env.OPENROUTER_TEXT_MODEL ?? "google/gemini-3.1-flash-lite";

  const imagePayload = await requestJson(
    `${OPENROUTER_URL}/images`,
    options.apiKey,
    {
      model: imageModel,
      prompt: buildImagePrompt(request.topic, request.context),
      response_format: "b64_json",
      aspect_ratio: "16:9",
    },
    fetchImpl,
    75_000,
  );

  const imageUrl = await ensureInlineImage(extractImageUrl(imagePayload), fetchImpl);
  let metadataPayload: unknown = null;
  try {
    metadataPayload = await requestJson(
      `${OPENROUTER_URL}/chat/completions`,
      options.apiKey,
      {
        model: textModel,
        temperature: 0.7,
        messages: [{ role: "user", content: metadataPrompt(request) }],
      },
      fetchImpl,
      20_000,
    );
  } catch {
    // The illustration is still useful when optional metadata is unavailable.
  }

  const { content, raw } = extractMetadata(metadataPayload);
  const title =
    typeof raw.title === "string" && raw.title.trim()
      ? raw.title.trim().slice(0, 80)
      : request.topic;
  const caption =
    typeof raw.caption === "string" && raw.caption.trim()
      ? raw.caption.trim().slice(0, 220)
      : translate(request.locale, "fallbackCaption", { topic: request.topic });

  return {
    id: crypto.randomUUID(),
    topic: request.topic,
    title,
    caption,
    imageUrl,
    hotspots: parseHotspots(content, request.locale),
    createdAt: Date.now(),
    locale: request.locale,
  };
}

export async function answerSceneQuestion(
  input: AskRequest,
  options: OpenRouterOptions,
): Promise<SceneExchange> {
  const request = validateAskRequest(input);
  if (!options.apiKey) {
    throw new GenerationError("OpenRouter is not configured. Add OPENROUTER_API_KEY to your environment.");
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const textModel = options.textModel ?? process.env.OPENROUTER_TEXT_MODEL ?? "google/gemini-3.1-flash-lite";
  const payload = await requestJson(
    `${OPENROUTER_URL}/chat/completions`,
    options.apiKey,
    {
      model: textModel,
      temperature: 0.4,
      messages: [{ role: "user", content: buildSceneQAPrompt(request) }],
    },
    fetchImpl,
    20_000,
    "question",
  );

  const answer = parseSceneAnswer(extractMessageContent(payload), request);
  return {
    id: crypto.randomUUID(),
    question: request.question,
    ...answer,
    createdAt: Date.now(),
    locale: request.locale,
  };
}
