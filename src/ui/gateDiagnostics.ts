/**
 * Diagnostics for Phase 3's hardware gate (plan decision 1): a summary line
 * per burst of MIDI notes, and the battery. Pure, with the timers and the
 * battery injected (tested in `__tests__/gateDiagnostics.test.ts`); the
 * browser wiring is `diagnosticsCapture.ts`. ASCII only, no note numbers.
 */
import type { NoteEvent } from '../types/music';

/** A burst ends this long after its last note; its line is written then. */
export const NOTE_BURST_GAP_MS = 2000;
export const BATTERY_EVERY_MS = 60_000;

export interface Timers {
  setTimeout(cb: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
  setInterval(cb: () => void, ms: number): unknown;
}

export const browserTimers: Timers = {
  setTimeout: (cb, ms) => globalThis.setTimeout(cb, ms),
  clearTimeout: (h) => globalThis.clearTimeout(h as ReturnType<typeof setTimeout>),
  setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
};

/** `notes 11 vel 64-127 (2 distinct)`; velocities as the raw MIDI value. */
export function formatNoteBurst(rawVelocities: readonly number[]): string {
  const min = Math.min(...rawVelocities);
  const max = Math.max(...rawVelocities);
  const distinct = new Set(rawVelocities).size;
  return `notes ${rawVelocities.length} vel ${min}-${max} (${distinct} distinct)`;
}

/** Counts `midi` note-ons; writes one line `NOTE_BURST_GAP_MS` after a burst's last one. */
export class MidiNoteSummary {
  private velocities: number[] = [];
  private pending: unknown = null;

  constructor(
    private readonly write: (text: string) => void,
    private readonly timers: Timers = browserTimers,
  ) {}

  note(e: Pick<NoteEvent, 'kind' | 'velocity' | 'source'>): void {
    if (e.source !== 'midi' || e.kind !== 'on') return;
    this.velocities.push(Math.round(e.velocity * 127));
    if (this.pending !== null) this.timers.clearTimeout(this.pending);
    this.pending = this.timers.setTimeout(() => this.flush(), NOTE_BURST_GAP_MS);
  }

  private flush(): void {
    this.pending = null;
    if (this.velocities.length === 0) return;
    this.write(formatNoteBurst(this.velocities));
    this.velocities = [];
  }
}

/** The part of `BatteryManager` used here. */
export interface BatteryLike {
  level: number;
  charging: boolean;
  addEventListener(type: 'levelchange' | 'chargingchange', cb: () => void): void;
}

interface Reading {
  t: number;
  text: string;
}

/** `83% not charging`. */
export function batteryText(b: Pick<BatteryLike, 'level' | 'charging'>): string {
  return `${Math.round(b.level * 100)}% ${b.charging ? 'charging' : 'not charging'}`;
}

/**
 * Writes a `battery` line at start, every `BATTERY_EVERY_MS` and on each
 * change, and keeps the first reading for the report header: the log's ring
 * and the issue URL drop old lines, so the header is where drain over a long
 * session shows.
 */
export class BatteryWatch {
  private first: Reading | null = null;
  private latest: Reading | null = null;

  constructor(
    private readonly write: (text: string) => void,
    private readonly now: () => number,
    private readonly timers: Timers = browserTimers,
  ) {}

  /** `getBattery` is `navigator.getBattery` bound, or undefined where it doesn't exist. */
  async start(getBattery: (() => Promise<BatteryLike>) | undefined): Promise<void> {
    if (!getBattery) return;
    let battery: BatteryLike;
    try {
      battery = await getBattery();
    } catch {
      return;
    }
    const read = () => {
      const r = { t: this.now(), text: batteryText(battery) };
      this.first ??= r;
      this.latest = r;
      this.write(r.text);
    };
    read();
    this.timers.setInterval(read, BATTERY_EVERY_MS);
    battery.addEventListener('levelchange', read);
    battery.addEventListener('chargingchange', read);
  }

  /** The header's value: `80% not charging (first 83% not charging, 1 min ago)`, or `n/a`. */
  header(): string {
    if (!this.first || !this.latest) return 'n/a';
    const mins = Math.round((this.now() - this.first.t) / 60_000);
    return `${this.latest.text} (first ${this.first.text}, ${mins} min ago)`;
  }
}
