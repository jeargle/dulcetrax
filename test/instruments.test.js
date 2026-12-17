import { describe, expect, it } from "vitest";
import { INSTRUMENTS, DEFAULT_INSTRUMENT, findInstrument } from "../src/instruments.js";

describe("instruments", () => {
  it("uses valid, distinct General MIDI programs", () => {
    const programs = INSTRUMENTS.map((i) => i.program);
    for (const program of programs) {
      expect(Number.isInteger(program) && program >= 0 && program <= 127).toBe(true);
    }
    expect(new Set(programs).size).toBe(programs.length);
  });

  it("has unique ids and names", () => {
    expect(new Set(INSTRUMENTS.map((i) => i.id)).size).toBe(INSTRUMENTS.length);
    expect(new Set(INSTRUMENTS.map((i) => i.name)).size).toBe(INSTRUMENTS.length);
  });

  it("defaults to the grand piano", () => {
    expect(DEFAULT_INSTRUMENT).toMatchObject({ id: "grand-piano", program: 0 });
  });

  it("finds instruments by id", () => {
    expect(findInstrument("strings")?.program).toBe(48);
    expect(findInstrument("kazoo")).toBeUndefined();
    expect(findInstrument(null)).toBeUndefined();
  });
});
