// Chords held down by pointer or key, and moving them when the key or
// register changes.

/**
 * @param {object} options
 * @param {import("../synth.js").Synth} options.synth
 * @param {(chord: object) => number[]} options.notesFor  The chord's notes now.
 * @param {() => number} options.getVelocity
 */
export function createChordHolds({ synth, notesFor, getVelocity }) {
  // Every chord being held: { chord, button, notes }.
  const holds = new Set();

  /** Start a chord and mark its button. Returns the function that releases it. */
  function press(chord, button) {
    const hold = { chord, button, notes: notesFor(chord) };
    holds.add(hold);
    button.classList.add("is-held");
    synth.chordOn(hold.notes, getVelocity());
    return () => {
      if (!holds.delete(hold)) return;
      synth.chordOff(hold.notes);
      // The button may also be held some other way (pointer and key at once).
      const stillHeld = [...holds].some((other) => other.button === hold.button);
      hold.button.classList.toggle("is-held", stillHeld);
    };
  }

  /** Move every held chord to the notes notesFor() gives now. */
  function retune() {
    for (const hold of holds) {
      const notes = notesFor(hold.chord);
      // Notes the old and new chord share keep ringing.
      synth.chordOn(notes.filter((note) => !hold.notes.includes(note)), getVelocity());
      synth.chordOff(hold.notes.filter((note) => !notes.includes(note)));
      hold.notes = notes;
    }
  }

  return { press, retune };
}
