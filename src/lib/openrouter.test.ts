import { describe, expect, it, vi } from "vitest";
import { answerSceneQuestion, generateScene } from "./openrouter";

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

  it("answers a scene question in the requested language", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      jsonResponse({
        choices: [
          {
            message: {
              content:
                '{"answer":"짧은 파장의 파란빛이 더 많이 산란되기 때문입니다.","followUps":["왜 보라색은 아닌가요?"],"suggestedTopic":"대기 중 빛의 산란"}',
            },
          },
        ],
      }),
    );

    const result = await answerSceneQuestion(
      {
        scene: {
          topic: "왜 하늘은 파란가요?",
          title: "하늘이 파란 이유",
          caption: "태양 빛이 대기를 통과합니다.",
          hotspots: ["태양광", "공기 분자"],
        },
        question: "왜 파란가요?",
        locale: "ko",
      },
      { apiKey: "test-key", fetchImpl: fetchMock },
    );

    expect(result.answer).toContain("파란빛");
    expect(result.followUps).toEqual(["왜 보라색은 아닌가요?"]);
    expect(result.suggestedTopic).toBe("대기 중 빛의 산란");
    expect(result.locale).toBe("ko");
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(body.model).toBe("google/gemini-3.1-flash-lite");
    expect(body.messages[0].content).toContain("Korean");
  });

  it("maps question-provider failures to safe errors", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse({ error: "secret" }, 429));

    await expect(
      answerSceneQuestion(
        {
          scene: { topic: "Sky", title: "Sky", caption: "Blue sky.", hotspots: [] },
          question: "Why blue?",
          locale: "en",
        },
        { apiKey: "test-key", fetchImpl: fetchMock },
      ),
    ).rejects.toThrow("The question service is busy. Please try again shortly.");
  });
});
