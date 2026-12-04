type LimiterOptions = {
  maxRequests?: number;
  windowMs?: number;
  maxConcurrent?: number;
  maxRecords?: number;
};

type RateRecord = {
  count: number;
  resetAt: number;
};

export class GenerationLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxConcurrent: number;
  private readonly maxRecords: number;
  private readonly records = new Map<string, RateRecord>();
  private active = 0;

  constructor(options: LimiterOptions = {}) {
    this.maxRequests = options.maxRequests ?? 12;
    this.windowMs = options.windowMs ?? 10 * 60 * 1000;
    this.maxConcurrent = options.maxConcurrent ?? 4;
    this.maxRecords = options.maxRecords ?? 1_000;
  }

  check(key: string, now = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
    if (this.records.size >= this.maxRecords) {
      for (const [recordKey, record] of this.records) {
        if (record.resetAt <= now) this.records.delete(recordKey);
      }
      while (this.records.size >= this.maxRecords) {
        const oldestKey = this.records.keys().next().value;
        if (!oldestKey) break;
        this.records.delete(oldestKey);
      }
    }

    const current = this.records.get(key);
    if (!current || current.resetAt <= now) {
      this.records.set(key, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (current.count >= this.maxRequests) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
      };
    }

    current.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  }

  acquire(): boolean {
    if (this.active >= this.maxConcurrent) return false;
    this.active += 1;
    return true;
  }

  release(): void {
    this.active = Math.max(0, this.active - 1);
  }
}

export function getClientKey(headers: Headers, trustProxy: boolean): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  if (trustProxy) {
    const forwardedFor = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (forwardedFor) return forwardedFor;
  }
  return "local";
}

export const generationLimiter = new GenerationLimiter();
export const questionLimiter = new GenerationLimiter({
  maxRequests: 30,
  windowMs: 10 * 60 * 1000,
  maxConcurrent: 4,
});
