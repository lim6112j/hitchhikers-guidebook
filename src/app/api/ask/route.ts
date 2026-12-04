import { NextResponse } from "next/server";
import { answerSceneQuestion } from "@/lib/openrouter";
import { getClientKey, questionLimiter } from "@/lib/rate-limit";
import { validateAskRequest } from "@/lib/scene-qa";
import { readLimitedBody, RequestBodyTooLargeError } from "@/lib/request-body";

export const maxDuration = 60;
const MAX_BODY_BYTES = 32_768;

export async function POST(request: Request) {
  const clientKey = getClientKey(request.headers, process.env.TRUST_PROXY === "1");
  const limit = questionLimiter.check(clientKey);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many questions. Please wait a few minutes and try again." },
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
      { error: "Send a valid JSON request with a question." },
      { status: 400 },
    );
  }

  let input;
  try {
    input = validateAskRequest(body);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid request." },
      { status: 400 },
    );
  }

  if (!process.env.OPENROUTER_API_KEY) {
    console.error("Question service is missing its provider credential");
    return NextResponse.json(
      { error: "The question service is unavailable right now." },
      { status: 503 },
    );
  }

  if (!questionLimiter.acquire()) {
    return NextResponse.json(
      { error: "The question service is busy right now. Please try again in a moment." },
      { status: 429 },
    );
  }

  try {
    const exchange = await answerSceneQuestion(input, { apiKey: process.env.OPENROUTER_API_KEY });
    return NextResponse.json({ exchange });
  } catch (error) {
    console.error("Question request failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json(
      { error: "Something went wrong while answering your question." },
      { status: 502 },
    );
  } finally {
    questionLimiter.release();
  }
}
