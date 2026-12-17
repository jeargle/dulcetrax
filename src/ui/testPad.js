// A one-octave row of note buttons and a few chords, for trying out the
// selected instrument until the chord GUI (#2) exists.

import { holdable } from "./hold.js";

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function noteName(midiNote) {
  return `${NOTE_NAMES[midiNote % 12]}${Math.floor(midiNote / 12) - 1}`;
}

const TEST_CHORDS = [
  { name: "C", notes: [60, 64, 67] },
  { name: "F", notes: [65, 69, 72] },
  { name: "G", notes: [67, 71, 74] },
  { name: "Am", notes: [69, 72, 76] },
];

export function createTestPad(notesContainer, chordsContainer, synth) {
  for (let note = 60; note <= 72; note++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = NOTE_NAMES[note % 12].includes("#") ? "key key--black" : "key";
    button.textContent = noteName(note);
    button.dataset.note = String(note);
    holdable(button, {
      press: () => synth.noteOn(note),
      release: () => synth.noteOff(note),
    });
    notesContainer.append(button);
  }

  for (const chord of TEST_CHORDS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chord";
    button.textContent = chord.name;
    button.dataset.chord = chord.name;
    holdable(button, {
      press: () => synth.chordOn(chord.notes),
      release: () => synth.chordOff(chord.notes),
    });
    chordsContainer.append(button);
  }
}
