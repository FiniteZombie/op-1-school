import { describe, expect, it } from 'vitest';
import { BatteryWatch, MidiNoteSummary, type BatteryLike, type Timers } from '../gateDiagnostics';

/** A clock and timers that move only when `advance` is called. */
function fakeTime() {
  let now = 0;
  let nextId = 1;
  const tasks = new Map<number, { at: number; cb: () => void; every?: number }>();
  const timers: Timers = {
    setTimeout: (cb, ms) => {
      const id = nextId++;
      tasks.set(id, { at: now + ms, cb });
      return id;
    },
    clearTimeout: (h) => {
      tasks.delete(h as number);
    },
    setInterval: (cb, ms) => {
      const id = nextId++;
      tasks.set(id, { at: now + ms, cb, every: ms });
      return id;
    },
  };
  function advance(ms: number): void {
    const end = now + ms;
    for (;;) {
      const due = [...tasks.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      const [id, task] = due;
      now = task.at;
      if (task.every) task.at += task.every;
      else tasks.delete(id);
      task.cb();
    }
    now = end;
  }
  return { timers, advance, now: () => now };
}

const midiOn = (velocity: number) => ({ kind: 'on' as const, velocity, source: 'midi' as const });

describe('MidiNoteSummary', () => {
  it('writes one line per burst, 2 s after its last note', () => {
    const time = fakeTime();
    const lines: Array<[number, string]> = [];
    const summary = new MidiNoteSummary((text) => lines.push([time.now(), text]), time.timers);
    // 11 notes over 1.5 s: 8 at velocity 1, 3 at 0.5.
    const velocities = [1, 1, 0.5, 1, 1, 0.5, 1, 1, 0.5, 1, 1];
    for (const [i, v] of velocities.entries()) {
      if (i > 0) time.advance(150);
      summary.note(midiOn(v));
    }
    expect(time.now()).toBe(1500);
    time.advance(1999);
    expect(lines).toEqual([]);
    time.advance(1);
    expect(lines).toEqual([[3500, 'notes 11 vel 64-127 (2 distinct)']]);
  });

  it('gives two lines for two groups 3 s apart', () => {
    const time = fakeTime();
    const lines: string[] = [];
    const summary = new MidiNoteSummary((text) => lines.push(text), time.timers);
    summary.note(midiOn(1));
    summary.note(midiOn(1));
    time.advance(3000);
    summary.note(midiOn(0.2));
    time.advance(3000);
    expect(lines).toEqual(['notes 2 vel 127-127 (1 distinct)', 'notes 1 vel 25-25 (1 distinct)']);
  });

  it('ignores touch notes and note-offs', () => {
    const time = fakeTime();
    const lines: string[] = [];
    const summary = new MidiNoteSummary((text) => lines.push(text), time.timers);
    summary.note({ kind: 'on', velocity: 1, source: 'touch' });
    summary.note({ kind: 'off', velocity: 0, source: 'midi' });
    time.advance(5000);
    expect(lines).toEqual([]);
  });
});

function fakeBattery(level: number, charging = false) {
  const listeners = new Map<string, Array<() => void>>();
  const battery: BatteryLike = {
    level,
    charging,
    addEventListener: (type, cb) => listeners.set(type, [...(listeners.get(type) ?? []), cb]),
  };
  const fire = (type: 'levelchange' | 'chargingchange') => listeners.get(type)?.forEach((cb) => cb());
  return { battery, fire };
}

describe('BatteryWatch', () => {
  it('writes at start, every 60 s and on a change, and keeps the first reading for the header', async () => {
    const time = fakeTime();
    const lines: Array<[number, string]> = [];
    const watch = new BatteryWatch((text) => lines.push([time.now(), text]), time.now, time.timers);
    const { battery, fire } = fakeBattery(0.83);
    await watch.start(() => Promise.resolve(battery));
    expect(lines).toEqual([[0, '83% not charging']]);

    time.advance(60_000);
    expect(lines.at(-1)).toEqual([60_000, '83% not charging']);

    time.advance(10_000);
    battery.level = 0.8;
    fire('levelchange');
    expect(lines.at(-1)).toEqual([70_000, '80% not charging']);
    expect(lines).toHaveLength(3);
    expect(`battery ${watch.header()}`).toBe('battery 80% not charging (first 83% not charging, 1 min ago)');
  });

  it('reads n/a and writes nothing without getBattery, or when it rejects', async () => {
    const time = fakeTime();
    const lines: string[] = [];
    const watch = new BatteryWatch((text) => lines.push(text), time.now, time.timers);
    await watch.start(undefined);
    expect(`battery ${watch.header()}`).toBe('battery n/a');

    await watch.start(() => Promise.reject(new Error('blocked')));
    time.advance(120_000);
    expect(watch.header()).toBe('n/a');
    expect(lines).toEqual([]);
  });
});
