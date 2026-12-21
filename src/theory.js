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

/** Semitones above the tonic for each degree of the natural minor scale. */
export const MINOR_SCALE = Object.freeze([0, 2, 3, 5, 7, 8, 10]);

export const SCALES = Object.freeze({ major: MAJOR_SCALE, minor: MINOR_SCALE });

export const TRIADS = Object.freeze({
  major: Object.freeze([0, 4, 7]),
  minor: Object.freeze([0, 3, 7]),
  diminished: Object.freeze([0, 3, 6]),
});

/** The quality of the triad built from every other note of a scale. */
function diatonicQuality(scale, degree) {
  const note = (step) => scale[(degree + step) % 7] + 12 * Math.floor((degree + step) / 7);
  const third = note(2) - note(0);
  const fifth = note(4) - note(0);
  if (fifth === 6) return "diminished";
  return third === 4 ? "major" : "minor";
}

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII"];

/** A roman numeral in the usual case for a chord quality: V, v, vii°. */
function romanNumeral(degree, quality) {
  if (quality === "major") return NUMERALS[degree];
  const numeral = NUMERALS[degree].toLowerCase();
  return quality === "diminished" ? `${numeral}°` : numeral;
}

/**
 * Every chord is { numeral, degree, quality, scale, row }: a triad of
 * `quality` on `degree` (0 = I) of `scale` ("major" or "minor"). `row` is
 * the row of its panel, "major" (top) or "minor" (bottom); the keyboard plays
 * the top row with 1-7 and the bottom row with Shift+1-7.
 */
function makeChord(degree, quality, scale, row) {
  return Object.freeze({ numeral: romanNumeral(degree, quality), degree, quality, scale, row });
}

/**
 * The chord buttons of the triad panel (#2): a major (upper case) and a
 * minor (lower case) triad on each degree of the major scale.
 */
export const ROMAN_CHORDS = Object.freeze(
  ["major", "minor"].flatMap((quality) =>
    NUMERALS.map((_, degree) => makeChord(degree, quality, "major", quality)),
  ),
);

/**
 * The chord buttons of the scale triad panel (#15): the triads of the major
 * scale (I ii iii IV V vi vii°) and of the natural minor scale on the same
 * tonic (i ii° III iv v VI VII).
 */
export const SCALE_CHORDS = Object.freeze(
  ["major", "minor"].flatMap((scale) =>
    NUMERALS.map((_, degree) =>
      makeChord(degree, diatonicQuality(SCALES[scale], degree), scale, scale),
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
  const root = tonic(key, register) + SCALES[chord.scale][chord.degree];
  return TRIADS[chord.quality].map((interval) => root + interval);
}

const SUFFIXES = { major: "", minor: "m", diminished: "°" };

/**
 * The chord's name in a key, e.g. ii in C -> "Dm", IV in F -> "Bb",
 * vii° in C -> "B°". Chords of the minor scale are spelled like its relative
 * major, so III in C is "Eb" rather than "D#".
 */
export function chordName(chord, key) {
  const flats = chord.scale === "minor" ? relativeMajor(key).flats : key.flats;
  const root = pitchClassName(key.pc + SCALES[chord.scale][chord.degree], flats);
  return `${root}${SUFFIXES[chord.quality]}`;
}

/** The major key that shares its notes with the minor key on `key`'s tonic. */
function relativeMajor(key) {
  return KEYS.find((k) => k.pc === (key.pc + 3) % 12);
}

// Hexatonic cycles (#4). These chords are named by key rather than by roman
// numeral, because moving around a cycle changes key.

const MAJOR_TRIAD_NAMES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const MINOR_TRIAD_NAMES = ["Cm", "C#m", "Dm", "Ebm", "Em", "Fm", "F#m", "Gm", "G#m", "Am", "Bbm", "Bm"];

/** A root-position major or minor triad named by its root, e.g. "Ab", "C#m". */
function keyedTriad(root, quality) {
  const name = (quality === "major" ? MAJOR_TRIAD_NAMES : MINOR_TRIAD_NAMES)[root];
  return Object.freeze({ id: name, root, quality, name });
}

/**
 * The four hexatonic cycles. Each holds the six triads that alternate P
 * (parallel: C <-> Cm) and L (leading-tone exchange: Cm <-> Ab) moves:
 * C Cm Ab Abm E Em, then back to C. The three major roots are a major third
 * apart, so they make an augmented triad (`roots`), and the four cycles
 * between them hold all 24 major and minor triads once. The triad opposite
 * each one in its cycle (C and Abm) is its hexatonic pole.
 */
export const HEXATONIC_CYCLES = Object.freeze(
  [0, 1, 2, 3].map((start) => {
    const roots = [start, start + 8, start + 4].map((pc) => pc % 12);
    return Object.freeze({
      id: `hexatonic-${MAJOR_TRIAD_NAMES[start]}`,
      roots: Object.freeze(roots.map((pc) => MAJOR_TRIAD_NAMES[pc])),
      chords: Object.freeze(
        roots.flatMap((pc) => [keyedTriad(pc, "major"), keyedTriad(pc, "minor")]),
      ),
    });
  }),
);

/**
 * The MIDI notes of a key-named triad in root position. The register works
 * as for keys: register 0 puts C on middle C (60) and B on 71.
 */
export function keyedTriadNotes(chord, register = DEFAULT_REGISTER) {
  const root = 60 + 12 * register + chord.root;
  return TRIADS[chord.quality].map((interval) => root + interval);
}

/**
 * A note, key or chord name as shown on screen, with real accidentals:
 * "Bb" -> "B♭", "C#m" -> "C♯m", "A#/Bb" -> "A♯/B♭". Ids and the names
 * above stay in ASCII; this is only for display.
 */
export function displayName(name) {
  return name.replace(/([A-G])b/g, "$1♭").replace(/#/g, "♯");
}

/**
 * A name as a screen reader should say it: "Bb" -> "B flat",
 * "C#m" -> "C sharp minor", "B°" -> "B diminished".
 */
export function spokenName(name) {
  return name
    .replace(/([A-G])b/g, "$1 flat")
    .replace(/([A-G])#/g, "$1 sharp")
    .replace(/m$/, " minor")
    .replace(/°$/, " diminished");
}
