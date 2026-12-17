// Initial set of instruments for dulcetrax.
//
// Each entry names a General MIDI program (0-127). Any General MIDI sound
// bank plays these, so the set does not depend on the bank we ship. Programs
// were picked to sound good holding chords, across the main GM families.

export const INSTRUMENTS = Object.freeze([
  { id: "grand-piano", name: "Grand Piano", program: 0 },
  { id: "electric-piano", name: "Electric Piano", program: 4 },
  { id: "harpsichord", name: "Harpsichord", program: 6 },
  { id: "vibraphone", name: "Vibraphone", program: 11 },
  { id: "marimba", name: "Marimba", program: 12 },
  { id: "drawbar-organ", name: "Drawbar Organ", program: 16 },
  { id: "church-organ", name: "Church Organ", program: 19 },
  { id: "accordion", name: "Accordion", program: 21 },
  { id: "nylon-guitar", name: "Nylon Guitar", program: 24 },
  { id: "steel-guitar", name: "Steel Guitar", program: 25 },
  { id: "harp", name: "Harp", program: 46 },
  { id: "strings", name: "Strings", program: 48 },
  { id: "choir", name: "Choir", program: 52 },
  { id: "brass", name: "Brass Section", program: 61 },
  { id: "flute", name: "Flute", program: 73 },
  { id: "warm-pad", name: "Warm Pad", program: 89 },
].map(Object.freeze));

export const DEFAULT_INSTRUMENT = INSTRUMENTS[0];

/** Look up an instrument by id. Returns undefined for unknown ids. */
export function findInstrument(id) {
  return INSTRUMENTS.find((instrument) => instrument.id === id);
}
