type LimiterOptions = {
  maxRequests?: number;
  windowMs?: number;
  maxConcurrent?: number;
};

type RateRecord = {
  count: number;
  resetAt: number;
};

export class GenerationLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxConcurrent: number;
  private readonly records = new Map<string, RateRecord>();
  private active = 0;

  constructor(options: LimiterOptions = {}) {
    this.maxRequests = options.maxRequests ?? 12;
    this.windowMs = options.windowMs ?? 10 * 60 * 1000;
    this.maxConcurrent = options.maxConcurrent ?? 4;
  }

  check(key: string, now = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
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

export const generationLimiter = new GenerationLimiter();
