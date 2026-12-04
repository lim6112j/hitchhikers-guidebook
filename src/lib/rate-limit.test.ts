import { describe, expect, it } from "vitest";
import { GenerationLimiter } from "./rate-limit";

describe("GenerationLimiter", () => {
  it("limits requests per client inside the time window", () => {
    const limiter = new GenerationLimiter({ maxRequests: 2, windowMs: 1_000 });
    expect(limiter.check("client-a", 0).allowed).toBe(true);
    expect(limiter.check("client-a", 100).allowed).toBe(true);
    expect(limiter.check("client-a", 200).allowed).toBe(false);
    expect(limiter.check("client-b", 200).allowed).toBe(true);
    expect(limiter.check("client-a", 1_001).allowed).toBe(true);
  });

  it("limits concurrent provider calls", () => {
    const limiter = new GenerationLimiter({ maxConcurrent: 1 });
    expect(limiter.acquire()).toBe(true);
    expect(limiter.acquire()).toBe(false);
    limiter.release();
    expect(limiter.acquire()).toBe(true);
  });
});
