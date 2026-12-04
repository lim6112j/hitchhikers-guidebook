import { describe, expect, it } from "vitest";
import { readLimitedBody, RequestBodyTooLargeError } from "./request-body";

function streamOf(chunks: Uint8Array[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

describe("readLimitedBody", () => {
  it("reads UTF-8 text within the byte limit", async () => {
    const body = streamOf([new TextEncoder().encode('{"topic":"바다"}')]);
    await expect(readLimitedBody(body, 100)).resolves.toBe('{"topic":"바다"}');
  });

  it("rejects multibyte payloads that exceed the byte limit", async () => {
    const body = streamOf([new TextEncoder().encode("한".repeat(20))]);
    await expect(readLimitedBody(body, 30)).rejects.toBeInstanceOf(RequestBodyTooLargeError);
  });

  it("rejects chunked bodies once the cumulative byte limit is exceeded", async () => {
    const body = streamOf([
      new TextEncoder().encode("12345"),
      new TextEncoder().encode("67890"),
    ]);
    await expect(readLimitedBody(body, 8)).rejects.toBeInstanceOf(RequestBodyTooLargeError);
  });
});
