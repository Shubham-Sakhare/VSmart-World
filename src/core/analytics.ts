export interface AnalyticsEvent {
  name: string;
  ts: number;
  data?: Record<string, string | number | boolean>;
}

/**
 * Privacy-respecting local analytics & diagnostic event ring buffer.
 * Never sends third-party tracking requests.
 */
export class Analytics {
  private events: AnalyticsEvent[] = [];
  private maxEvents = 250;
  private counters = new Map<string, number>();

  track(name: string, data?: Record<string, string | number | boolean>): void {
    this.events.push({ name, ts: Date.now(), data });
    if (this.events.length > this.maxEvents) {
      this.events.shift();
    }
    this.counters.set(name, (this.counters.get(name) ?? 0) + 1);
  }

  getCount(name: string): number {
    return this.counters.get(name) ?? 0;
  }

  getRecent(limit = 50): AnalyticsEvent[] {
    return this.events.slice(-limit);
  }

  getSummary(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const [k, v] of this.counters.entries()) out[k] = v;
    return out;
  }
}
