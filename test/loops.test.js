import { describe, expect, it } from "vitest";
import { DEFAULT_LOOP, LOOPS, describeLoop, findLoop, loopSteps, stepCount } from "../src/loops.js";

describe("loops", () => {
  it("have unique ids and patterns that fill their measures", () => {
    expect(new Set(LOOPS.map((l) => l.id)).size).toBe(LOOPS.length);
    for (const loop of LOOPS) {
      // loopSteps throws on a wrong length, drum or character.
      expect(loopSteps(loop)).toHaveLength(stepCount(loop));
    }
  });

  it("have grids that match their time signatures", () => {
    for (const { id, timeSignature, beatsPerMeasure } of LOOPS) {
      const [beats, unit] = timeSignature;
      // Compound time, such as 6/8, counts dotted beats.
      expect(beatsPerMeasure, id).toBe(unit === 8 && beats % 3 === 0 ? beats / 3 : beats);
    }
  });

  it("put bar marks only between measures", () => {
    for (const loop of LOOPS) {
      for (const [drum, pattern] of Object.entries(loop.pattern)) {
        const bars = pattern.split("|");
        expect(bars, `${loop.id} ${drum}`).toHaveLength(loop.measures);
        expect(new Set(bars.map((bar) => bar.length)).size, `${loop.id} ${drum}`).toBe(1);
      }
    }
  });

  it("can be looked up and described", () => {
    expect(findLoop("click")).toBe(DEFAULT_LOOP);
    expect(findLoop("nope")).toBeUndefined();
    expect(describeLoop(DEFAULT_LOOP)).toBe("4/4 · 1 measure");
    expect(describeLoop(findLoop("slow-blues"))).toBe("6/8 · 2 measures");
  });

  it("start with a 4/4 click, the same on every beat", () => {
    const hits = loopSteps(DEFAULT_LOOP).flatMap((step, i) => step.map((hit) => ({ i, ...hit })));
    expect(hits).toEqual([
      { i: 0, note: 33, velocity: 120 },
      { i: 4, note: 33, velocity: 120 },
      { i: 8, note: 33, velocity: 120 },
      { i: 12, note: 33, velocity: 120 },
    ]);
  });

  it("scale their hits by their level", () => {
    const [first] = loopSteps({ ...DEFAULT_LOOP, level: 0.5 });
    expect(first).toEqual([{ note: 33, velocity: 60 }]);
  });

  it("reject malformed patterns", () => {
    const withPattern = (pattern) => () => loopSteps({ ...DEFAULT_LOOP, pattern });
    expect(withPattern({ metronomeClick: "x..." })).toThrow(/4 steps, expected 16/);
    expect(withPattern({ cowbell: "x...............", })).toThrow(/unknown drum/);
    expect(withPattern({ metronomeClick: "?..............." })).toThrow(/unknown hit/);
  });
});
