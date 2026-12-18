// Music theory helpers for the chord GUIs. Everything here is plain data and
// pure functions in MIDI note numbers (60 = middle C), so it is easy to test.

/**
 * The twelve keys, in the order the key selector shows them. `pc` is the
 * pitch class (C = 0). `flats` says whether chord names in this key are
 * spelled with flats (Bb, Eb) rather than sharps (A#, D#).
 */
export const KEYS = Object.freeze([
  { id: "A", label: "A", pc: 9, flats: false },
  { id: "Bb", label: "A#/Bb", pc: 10, flats: true },
  { id: "B", label: "B", pc: 11, flats: false },
  { id: "C", label: "C", pc: 0, flats: false },
  { id: "Db", label: "C#/Db", pc: 1, flats: true },
  { id: "D", label: "D", pc: 2, flats: false },
  { id: "Eb", label: "D#/Eb", pc: 3, flats: true },
  { id: "E", label: "E", pc: 4, flats: false },
  { id: "F", label: "F", pc: 5, flats: true },
  { id: "Gb", label: "F#/Gb", pc: 6, flats: true },
  { id: "G", label: "G", pc: 7, flats: false },
  { id: "Ab", label: "G#/Ab", pc: 8, flats: true },
].map(Object.freeze));

export const DEFAULT_KEY = KEYS.find((key) => key.id === "C");

/** Look up a key by id. Returns undefined for unknown ids. */
export function findKey(id) {
  return KEYS.find((key) => key.id === id);
}

const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

/** Name of a pitch class (0-11), with sharps or flats. */
export function pitchClassName(pc, flats = false) {
  return (flats ? FLAT_NAMES : SHARP_NAMES)[((pc % 12) + 12) % 12];
}

/** Name of a MIDI note with its octave, e.g. 60 -> "C4". */
export function noteName(note, flats = false) {
  return `${pitchClassName(note, flats)}${Math.floor(note / 12) - 1}`;
}

/** Semitones above the tonic for each degree of the major scale. */
export const MAJOR_SCALE = Object.freeze([0, 2, 4, 5, 7, 9, 11]);

export const TRIADS = Object.freeze({
  major: Object.freeze([0, 4, 7]),
  minor: Object.freeze([0, 3, 7]),
});

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII"];

/**
 * The chord buttons of the triad panel: a major (upper case) and a minor
 * (lower case) triad on each degree of the major scale.
 */
export const ROMAN_CHORDS = Object.freeze(
  ["major", "minor"].flatMap((quality) =>
    NUMERALS.map((numeral, degree) =>
      Object.freeze({
        numeral: quality === "major" ? numeral : numeral.toLowerCase(),
        degree,
        quality,
      }),
    ),
  ),
);

/**
 * Registers are counted in octaves from the default one, which starts on
 * middle C (C4 = 60): register 0 puts the tonic of key C on 60 and the
 * tonic of key B on 71. The range keeps every triad within MIDI 0-127.
 */
export const REGISTER_MIN = -4;
export const REGISTER_MAX = 3;
export const DEFAULT_REGISTER = 0;

export function clampRegister(register) {
  return Math.min(REGISTER_MAX, Math.max(REGISTER_MIN, Math.trunc(register) || 0));
}

/** The octave number (as in C4) at the bottom of a register. */
export function registerOctave(register) {
  return 4 + register;
}

/** MIDI note of the tonic of `key` in `register`. */
export function tonic(key, register = DEFAULT_REGISTER) {
  return 60 + 12 * register + key.pc;
}

/**
 * The MIDI notes of a roman-numeral chord in a key and register, in root
 * position: e.g. ii in C, register 0 -> [62, 65, 69] (D F A).
 */
export function chordNotes(chord, key, register = DEFAULT_REGISTER) {
  const root = tonic(key, register) + MAJOR_SCALE[chord.degree];
  return TRIADS[chord.quality].map((interval) => root + interval);
}

/** The chord's name in a key, e.g. ii in C -> "Dm", IV in F -> "Bb". */
export function chordName(chord, key) {
  const root = pitchClassName(key.pc + MAJOR_SCALE[chord.degree], key.flats);
  return chord.quality === "minor" ? `${root}m` : root;
}
