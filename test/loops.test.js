import { describe, expect, it } from "vitest";
import { DEFAULT_LOOP, LOOPS, loopSteps, stepCount } from "../src/loops.js";

describe("loops", () => {
  it("have unique ids and patterns that fill their measures", () => {
    expect(new Set(LOOPS.map((l) => l.id)).size).toBe(LOOPS.length);
    for (const loop of LOOPS) {
      // loopSteps throws on a wrong length, drum or character.
      expect(loopSteps(loop)).toHaveLength(stepCount(loop));
    }
  });

  it("start with a 4/4 click with a bell on the first beat", () => {
    const hits = loopSteps(DEFAULT_LOOP).flatMap((step, i) => step.map((hit) => ({ i, ...hit })));
    expect(hits).toEqual([
      { i: 0, note: 34, velocity: 120 },
      { i: 4, note: 33, velocity: 120 },
      { i: 8, note: 33, velocity: 120 },
      { i: 12, note: 33, velocity: 120 },
    ]);
  });

  it("reject malformed patterns", () => {
    const withPattern = (pattern) => () => loopSteps({ ...DEFAULT_LOOP, pattern });
    expect(withPattern({ metronomeClick: "x..." })).toThrow(/4 steps, expected 16/);
    expect(withPattern({ cowbell: "x...............", })).toThrow(/unknown drum/);
    expect(withPattern({ metronomeClick: "?..............." })).toThrow(/unknown hit/);
  });
});
