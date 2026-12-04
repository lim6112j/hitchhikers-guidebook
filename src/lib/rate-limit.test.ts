import { describe, expect, it } from "vitest";
import { GenerationLimiter, getClientKey } from "./rate-limit";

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

  it("evicts old records when the key cache is full", () => {
    const limiter = new GenerationLimiter({ maxRequests: 1, windowMs: 1_000, maxRecords: 2 });
    expect(limiter.check("a", 0).allowed).toBe(true);
    expect(limiter.check("b", 0).allowed).toBe(true);
    expect(limiter.check("c", 0).allowed).toBe(true);
    expect(limiter.check("a", 100).allowed).toBe(true);
  });

  it("only trusts forwarded headers when proxy trust is enabled", () => {
    const headers = new Headers({
      "x-real-ip": "203.0.113.10",
      "x-forwarded-for": "198.51.100.20, 10.0.0.1",
    });
    expect(getClientKey(headers, false)).toBe("203.0.113.10");
    expect(getClientKey(new Headers({ "x-forwarded-for": "198.51.100.20" }), false)).toBe("local");
    expect(getClientKey(new Headers({ "x-forwarded-for": "198.51.100.20, 10.0.0.1" }), true)).toBe("198.51.100.20");
  });
});
