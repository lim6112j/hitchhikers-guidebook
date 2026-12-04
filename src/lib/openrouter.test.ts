import { describe, expect, it, vi } from "vitest";
import { generateScene } from "./openrouter";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("generateScene", () => {
  it("generates an image, requests hotspots, and returns a durable scene", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ data: [{ b64_json: "aW1hZ2U=" }] }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          choices: [
            {
              message: {
                content:
                  '{"hotspots":[{"label":"Atmosphere","x":42,"y":35}]}',
              },
            },
          ],
        }),
      );

    const scene = await generateScene(
      { topic: "Why is the sky blue?", context: ["Light"] },
      { apiKey: "test-key", fetchImpl: fetchMock },
    );

    expect(scene.imageUrl).toBe("data:image/png;base64,aW1hZ2U=");
    expect(scene.topic).toBe("Why is the sky blue?");
    expect(scene.hotspots).toEqual([{ label: "Atmosphere", x: 42, y: 35 }]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const imageHeaders = new Headers(fetchMock.mock.calls[0][1]?.headers);
    const metadataHeaders = new Headers(fetchMock.mock.calls[1][1]?.headers);
    const imageBody = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(imageBody.aspect_ratio).toBe("16:9");
    expect(imageHeaders.get("Authorization")).toBe("Bearer test-key");
    expect(metadataHeaders.get("Authorization")).toBe("Bearer test-key");
    const metadataBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    expect(metadataBody.model).toBe("google/gemini-3.1-flash-lite");
  });

  it("surfaces a safe provider error", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: "secret provider detail" }, 429));

    await expect(
      generateScene(
        { topic: "Space" },
        { apiKey: "test-key", fetchImpl: fetchMock },
      ),
    ).rejects.toThrow("The image provider is busy. Please try again shortly.");
  });

  it("fails clearly when the API key is missing", async () => {
    await expect(
      generateScene(
        { topic: "Space" },
        { apiKey: "", fetchImpl: vi.fn() },
      ),
    ).rejects.toThrow("OpenRouter is not configured");
  });

  it("keeps the generated image with localized fallbacks when metadata generation fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: [{ b64_json: "aW1hZ2U=" }] }))
      .mockResolvedValueOnce(jsonResponse({ error: "secret" }, 429));

    const scene = await generateScene(
      { topic: "우주", locale: "ko" },
      { apiKey: "test-key", fetchImpl: fetchMock },
    );

    expect(scene.imageUrl).toBe("data:image/png;base64,aW1hZ2U=");
    expect(scene.title).toBe("우주");
    expect(scene.caption).toBe("우주에 대한 시각적 탐험.");
    expect(scene.hotspots).toEqual([{ label: "이 장면 탐험하기", x: 50, y: 50 }]);
    expect(scene.locale).toBe("ko");
    const metadataBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    expect(metadataBody.messages[0].content).toContain("Korean");
  });

  it("maps malformed provider JSON to a safe error", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response("secret provider detail", { status: 200 }),
    );

    await expect(
      generateScene(
        { topic: "Space" },
        { apiKey: "test-key", fetchImpl: fetchMock },
      ),
    ).rejects.toThrow("The image provider returned an invalid response.");
  });

  it("rejects null image entries with a safe error", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse({ data: [null] }));

    await expect(
      generateScene(
        { topic: "Space" },
        { apiKey: "test-key", fetchImpl: fetchMock },
      ),
    ).rejects.toThrow("The image provider returned an unsupported image");
  });
});
