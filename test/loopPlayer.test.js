import { beforeEach, describe, expect, it } from "vitest";
import { LoopPlayer, TICK_MS, clampTempo } from "../src/loopPlayer.js";
import { DEFAULT_LOOP } from "../src/loops.js";

// The click with its first beat accented, so that tests can tell beats apart.
const LOOP = { ...DEFAULT_LOOP, pattern: { metronomeClick: "X...x...x...x..." } };
const FIRST = 120;
const OTHER = 90;

// A player on a fake clock. run(seconds) moves the clock on, ticking as usual.
function fakePlayer(options) {
  const f = { time: 10, hits: [], timers: 0, tick: null };
  f.player = new LoopPlayer({
    loop: LOOP,
    now: () => f.time,
    hit: (note, velocity, time) => f.hits.push({ note, velocity, time }),
    startTimer(callback) {
      f.timers += 1;
      f.tick = callback;
      return () => {
        f.timers -= 1;
        f.tick = null;
      };
    },
    ...options,
  });
  f.run = (seconds) => {
    const ticks = Math.round((seconds * 1000) / TICK_MS);
    for (let i = 0; i < ticks; i++) {
      f.time += TICK_MS / 1000;
      f.tick?.();
    }
  };
  f.gaps = () => f.hits.slice(1).map((hit, i) => hit.time - f.hits[i].time);
  return f;
}

describe("LoopPlayer", () => {
  let f;
  beforeEach(() => {
    f = fakePlayer({ tempo: 120 });
  });

  it.each([40, 100, 240])("plays evenly spaced beats at %i BPM", (tempo) => {
    f = fakePlayer({ tempo });
    f.player.start();
    f.run(10);
    expect(f.hits.length).toBeGreaterThan(5);
    for (const gap of f.gaps()) expect(gap).toBeCloseTo(60 / tempo, 6);
  });

  it("wraps around to the first beat", () => {
    f.player.start();
    f.run(4);
    expect(f.hits.slice(0, 8).map((h) => h.velocity)).toEqual([
      FIRST, OTHER, OTHER, OTHER, FIRST, OTHER, OTHER, OTHER,
    ]);
  });

  it("schedules hits ahead of the clock", () => {
    const late = [];
    f.player.hit = (_note, _velocity, time) => {
      if (time < f.time) late.push(time);
    };
    f.player.start();
    f.run(5);
    expect(late).toEqual([]);
  });

  it("keeps its place when the tempo changes", () => {
    f.player.start();
    f.run(1.2); // three beats in
    expect(f.hits).toHaveLength(3);
    f.player.setTempo(60);
    f.run(3);
    expect(f.hits.slice(0, 5).map((h) => h.velocity)).toEqual([FIRST, OTHER, OTHER, OTHER, FIRST]);
    const gaps = f.gaps();
    // Part of the third beat had already gone by at the old tempo.
    expect(gaps[2]).toBeGreaterThan(0.5);
    expect(gaps[2]).toBeLessThan(1);
    expect(gaps[3]).toBeCloseTo(1, 6);
  });

  it("skips hits missed in a stall and stays on the beat", () => {
    f.player.start();
    f.run(0.2);
    f.time += 3;
    f.hits.length = 0;
    f.tick();
    f.run(1);
    for (const { time } of f.hits) {
      expect(time).toBeGreaterThan(13.1);
      const beats = (time - 10.05) / 0.5;
      expect(beats).toBeCloseTo(Math.round(beats), 6);
    }
    expect(f.hits.length).toBeLessThanOrEqual(3);
  });

  it("stops, and starts again from the first beat", () => {
    f.player.start();
    f.player.start();
    expect(f.timers).toBe(1);
    f.run(0.7);
    f.player.stop();
    expect(f.player.isPlaying).toBe(false);
    expect(f.timers).toBe(0);
    f.hits.length = 0;
    f.run(2);
    expect(f.hits).toEqual([]);
    f.player.start();
    expect(f.hits[0].velocity).toBe(FIRST);
  });

  it("changes loop from its first beat", () => {
    f.player.start();
    f.run(0.7);
    f.hits.length = 0;
    f.player.setLoop({ ...DEFAULT_LOOP, pattern: { metronomeClick: "xx.............." } });
    f.run(0.4);
    expect(f.hits.map((h) => h.note)).toEqual([33, 33]);
  });
});

describe("clampTempo", () => {
  it("keeps tempos whole and in range", () => {
    expect([10, 99.6, 999, undefined, NaN].map(clampTempo)).toEqual([40, 100, 240, 100, 100]);
  });
});
