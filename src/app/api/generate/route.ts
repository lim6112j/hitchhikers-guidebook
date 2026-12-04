import { NextResponse } from "next/server";
import { GenerationError, validateGenerationRequest } from "@/lib/flipbook";
import { generateScene } from "@/lib/openrouter";
import { generationLimiter, getClientKey } from "@/lib/rate-limit";
import { readLimitedBody, RequestBodyTooLargeError } from "@/lib/request-body";

export const maxDuration = 120;
const MAX_BODY_BYTES = 16_384;

export async function POST(request: Request) {
  const clientKey = getClientKey(request.headers, process.env.TRUST_PROXY === "1");
  const limit = generationLimiter.check(clientKey);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    const text = await readLimitedBody(request.body, MAX_BODY_BYTES);
    body = JSON.parse(text);
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) {
      return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    }
    return NextResponse.json(
      { error: "Send a valid JSON request with a topic." },
      { status: 400 },
    );
  }

  let input;
  try {
    input = validateGenerationRequest(body);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid request." },
      { status: 400 },
    );
  }

  if (!process.env.OPENROUTER_API_KEY) {
    return NextResponse.json(
      { error: "OpenRouter is not configured. Add OPENROUTER_API_KEY to your environment." },
      { status: 503 },
    );
  }

  if (!generationLimiter.acquire()) {
    return NextResponse.json(
      { error: "The studio is busy right now. Please try again in a moment." },
      { status: 429 },
    );
  }

  try {
    const scene = await generateScene(input, { apiKey: process.env.OPENROUTER_API_KEY });
    return NextResponse.json({ scene });
  } catch (error) {
    const message =
      error instanceof GenerationError
        ? error.message
        : "Something went wrong while generating this scene.";
    return NextResponse.json({ error: message }, { status: 502 });
  } finally {
    generationLimiter.release();
  }
}
