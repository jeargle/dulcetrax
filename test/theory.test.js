import { describe, expect, it } from "vitest";
import {
  KEYS,
  DEFAULT_KEY,
  findKey,
  ROMAN_CHORDS,
  DEFAULT_REGISTER,
  REGISTER_MIN,
  REGISTER_MAX,
  clampRegister,
  registerOctave,
  chordNotes,
  chordName,
  noteName,
  tonic,
} from "../src/theory.js";

const chord = (numeral) => ROMAN_CHORDS.find((c) => c.numeral === numeral);

describe("keys", () => {
  it("has all twelve pitch classes once", () => {
    expect(KEYS).toHaveLength(12);
    expect(new Set(KEYS.map((k) => k.pc)).size).toBe(12);
    expect(new Set(KEYS.map((k) => k.id)).size).toBe(12);
  });

  it("defaults to C", () => {
    expect(DEFAULT_KEY).toMatchObject({ id: "C", pc: 0 });
    expect(findKey("Bb")?.label).toBe("A#/Bb");
    expect(findKey("H")).toBeUndefined();
  });
});

describe("roman chords", () => {
  it("lists I-VII major then i-vii minor", () => {
    expect(ROMAN_CHORDS.map((c) => c.numeral)).toEqual([
      "I", "II", "III", "IV", "V", "VI", "VII",
      "i", "ii", "iii", "iv", "v", "vi", "vii",
    ]);
  });

  it("builds triads in C around middle C", () => {
    expect(chordNotes(chord("I"), DEFAULT_KEY)).toEqual([60, 64, 67]);
    expect(chordNotes(chord("ii"), DEFAULT_KEY)).toEqual([62, 65, 69]);
    expect(chordNotes(chord("V"), DEFAULT_KEY)).toEqual([67, 71, 74]);
    expect(chordNotes(chord("vi"), DEFAULT_KEY)).toEqual([69, 72, 76]);
    expect(chordNotes(chord("VII"), DEFAULT_KEY)).toEqual([71, 75, 78]);
    expect(chordNotes(chord("i"), DEFAULT_KEY)).toEqual([60, 63, 67]);
  });

  it("applies the key and register", () => {
    const g = findKey("G");
    expect(chordNotes(chord("I"), g)).toEqual([67, 71, 74]);
    expect(chordNotes(chord("IV"), g, -1)).toEqual([60, 64, 67]);
    expect(chordNotes(chord("I"), DEFAULT_KEY, 1)).toEqual([72, 76, 79]);
  });

  it("names chords with the key's spelling", () => {
    expect(chordName(chord("ii"), DEFAULT_KEY)).toBe("Dm");
    expect(chordName(chord("IV"), findKey("F"))).toBe("Bb");
    expect(chordName(chord("V"), findKey("Gb"))).toBe("Db");
    expect(chordName(chord("iii"), findKey("E"))).toBe("G#m");
  });
});

describe("registers", () => {
  it("starts the default register on middle C", () => {
    expect(DEFAULT_REGISTER).toBe(0);
    expect(tonic(DEFAULT_KEY)).toBe(60);
    expect(noteName(60)).toBe("C4");
    expect(registerOctave(DEFAULT_REGISTER)).toBe(4);
  });

  it("clamps to a range that keeps every chord within MIDI 0-127", () => {
    expect(clampRegister(99)).toBe(REGISTER_MAX);
    expect(clampRegister(-99)).toBe(REGISTER_MIN);
    expect(clampRegister(NaN)).toBe(0);
    for (const key of KEYS) {
      for (const c of ROMAN_CHORDS) {
        expect(Math.min(...chordNotes(c, key, REGISTER_MIN))).toBeGreaterThanOrEqual(0);
        expect(Math.max(...chordNotes(c, key, REGISTER_MAX))).toBeLessThanOrEqual(127);
      }
    }
  });
});
