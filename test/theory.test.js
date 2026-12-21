import { describe, expect, it } from "vitest";
import {
  KEYS,
  DEFAULT_KEY,
  findKey,
  ROMAN_CHORDS,
  SCALE_CHORDS,
  DEFAULT_REGISTER,
  REGISTER_MIN,
  REGISTER_MAX,
  clampRegister,
  registerOctave,
  chordNotes,
  chordName,
  noteName,
  tonic,
  HEXATONIC_CYCLES,
  keyedTriadNotes,
  displayName,
  spokenName,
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

const scaleChord = (scale, numeral) =>
  SCALE_CHORDS.find((c) => c.scale === scale && c.numeral === numeral);

describe("scale chords", () => {
  it("lists the triads of the major scale then the minor scale", () => {
    expect(SCALE_CHORDS.map((c) => c.numeral)).toEqual([
      "I", "ii", "iii", "IV", "V", "vi", "vii°",
      "i", "ii°", "III", "iv", "v", "VI", "VII",
    ]);
    expect(SCALE_CHORDS.slice(0, 7).every((c) => c.row === "major")).toBe(true);
    expect(SCALE_CHORDS.slice(7).every((c) => c.row === "minor")).toBe(true);
  });

  it("builds both rows on the same tonic", () => {
    expect(chordNotes(scaleChord("major", "I"), DEFAULT_KEY)).toEqual([60, 64, 67]);
    expect(chordNotes(scaleChord("minor", "i"), DEFAULT_KEY)).toEqual([60, 63, 67]);
    expect(chordNotes(scaleChord("major", "vii°"), DEFAULT_KEY)).toEqual([71, 74, 77]);
    expect(chordNotes(scaleChord("minor", "ii°"), DEFAULT_KEY)).toEqual([62, 65, 68]);
    expect(chordNotes(scaleChord("minor", "III"), DEFAULT_KEY)).toEqual([63, 67, 70]);
    expect(chordNotes(scaleChord("minor", "VII"), DEFAULT_KEY)).toEqual([70, 74, 77]);
  });

  it("names the chords of C major and C minor", () => {
    const names = SCALE_CHORDS.map((c) => chordName(c, DEFAULT_KEY));
    expect(names).toEqual([
      "C", "Dm", "Em", "F", "G", "Am", "B°",
      "Cm", "D°", "Eb", "Fm", "Gm", "Ab", "Bb",
    ]);
  });

  it("spells minor-scale chords like the relative major", () => {
    const names = (key, scale) =>
      SCALE_CHORDS.filter((c) => c.scale === scale).map((c) => chordName(c, key));
    expect(names(findKey("A"), "minor")).toEqual(["Am", "B°", "C", "Dm", "Em", "F", "G"]);
    expect(names(findKey("Gb"), "minor")).toEqual(["F#m", "G#°", "A", "Bm", "C#m", "D", "E"]);
    expect(names(findKey("Eb"), "minor")).toEqual(["Ebm", "F°", "Gb", "Abm", "Bbm", "B", "Db"]);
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
      for (const c of [...ROMAN_CHORDS, ...SCALE_CHORDS]) {
        expect(Math.min(...chordNotes(c, key, REGISTER_MIN))).toBeGreaterThanOrEqual(0);
        expect(Math.max(...chordNotes(c, key, REGISTER_MAX))).toBeLessThanOrEqual(127);
      }
    }
  });
});

describe("hexatonic cycles", () => {
  const names = (cycle) => cycle.chords.map((c) => c.name);
  const pcs = (notes) => new Set(notes.map((n) => n % 12));

  it("lists the four cycles, alternating major and minor", () => {
    expect(HEXATONIC_CYCLES.map(names)).toEqual([
      ["C", "Cm", "Ab", "G#m", "E", "Em"],
      ["Db", "C#m", "A", "Am", "F", "Fm"],
      ["D", "Dm", "Bb", "Bbm", "F#", "F#m"],
      ["Eb", "Ebm", "B", "Bm", "G", "Gm"],
    ]);
    expect(HEXATONIC_CYCLES[0].roots).toEqual(["C", "Ab", "E"]);
  });

  it("holds all 24 major and minor triads once", () => {
    const all = HEXATONIC_CYCLES.flatMap((cycle) => cycle.chords);
    expect(all).toHaveLength(24);
    expect(new Set(all.map((c) => `${c.root}${c.quality}`)).size).toBe(24);
    expect(new Set(all.map((c) => c.id)).size).toBe(24);
  });

  it("moves one note by a semitone between neighbours", () => {
    for (const cycle of HEXATONIC_CYCLES) {
      cycle.chords.forEach((chord, i) => {
        const next = cycle.chords[(i + 1) % 6];
        const a = pcs(keyedTriadNotes(chord));
        const b = pcs(keyedTriadNotes(next));
        const shared = [...a].filter((pc) => b.has(pc));
        expect(shared, `${chord.name} -> ${next.name}`).toHaveLength(2);
        const [from] = [...a].filter((pc) => !b.has(pc));
        const [to] = [...b].filter((pc) => !a.has(pc));
        expect([1, 11]).toContain((to - from + 12) % 12);
      });
    }
  });

  it("puts each chord's hexatonic pole straight across", () => {
    for (const cycle of HEXATONIC_CYCLES) {
      cycle.chords.forEach((chord, i) => {
        const pole = cycle.chords[(i + 3) % 6];
        const a = pcs(keyedTriadNotes(chord));
        expect([...pcs(keyedTriadNotes(pole))].some((pc) => a.has(pc))).toBe(false);
      });
    }
  });

  it("builds root-position triads in the register", () => {
    const [c, cm, ab] = HEXATONIC_CYCLES[0].chords;
    expect(keyedTriadNotes(c)).toEqual([60, 64, 67]);
    expect(keyedTriadNotes(cm)).toEqual([60, 63, 67]);
    expect(keyedTriadNotes(ab)).toEqual([68, 72, 75]);
    expect(keyedTriadNotes(c, -1)).toEqual([48, 52, 55]);
    const bm = HEXATONIC_CYCLES[3].chords.find((ch) => ch.name === "Bm");
    expect(keyedTriadNotes(bm, REGISTER_MAX).at(-1)).toBeLessThanOrEqual(127);
    expect(keyedTriadNotes(c, REGISTER_MIN)[0]).toBeGreaterThanOrEqual(0);
  });
});

describe("display names", () => {
  it("uses real flat and sharp signs", () => {
    expect(displayName("Bb")).toBe("B♭");
    expect(displayName("C#m")).toBe("C♯m");
    expect(displayName("A#/Bb")).toBe("A♯/B♭");
    expect(displayName("Bbm")).toBe("B♭m");
    expect(displayName("B")).toBe("B");
    expect(displayName("B°")).toBe("B°");
  });

  it("spells them out for screen readers", () => {
    expect(spokenName("Eb")).toBe("E flat");
    expect(spokenName("F#m")).toBe("F sharp minor");
    expect(spokenName("B°")).toBe("B diminished");
    expect(spokenName("A#/Bb")).toBe("A sharp/B flat");
  });
});
