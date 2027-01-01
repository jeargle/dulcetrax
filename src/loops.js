// Drum loops (#18), as plain data. The click track is just the simplest loop.
//
// A loop has:
//   id, name       unique id and display name
//   timeSignature  [beats, unit], such as [4, 4]
//   measures       how many measures before it repeats
//   beatsPerMeasure, stepsPerBeat
//                  the grid. The tempo counts these beats.
//   pattern        drum name (see DRUMS) -> one character per step:
//                  "X" accent, "x" normal, "o" soft, "." rest.
//                  "|" may be used between measures and is ignored.

/** Drum name -> General MIDI percussion note. */
export const DRUMS = Object.freeze({
  // Made for metronomes. They are in GS and GM2 drum kits, and unlike the wood
  // blocks they sit in the middle of the stereo field.
  metronomeClick: 33,
  metronomeBell: 34,
});

/** Pattern character -> MIDI velocity. */
const VELOCITY = Object.freeze({ X: 120, x: 90, o: 50 });

export const LOOPS = Object.freeze([
  {
    id: "click",
    name: "Click",
    timeSignature: [4, 4],
    measures: 1,
    beatsPerMeasure: 4,
    stepsPerBeat: 4,
    pattern: {
      metronomeBell: "X...............",
      metronomeClick: "....X...X...X...",
    },
  },
]);

export const DEFAULT_LOOP = LOOPS[0];

/** How many steps a loop has before it repeats. */
export function stepCount({ measures, beatsPerMeasure, stepsPerBeat }) {
  return measures * beatsPerMeasure * stepsPerBeat;
}

/** The hits of a loop: one array of { note, velocity } for every step. */
export function loopSteps(loop) {
  const steps = Array.from({ length: stepCount(loop) }, () => []);
  for (const [drum, pattern] of Object.entries(loop.pattern)) {
    const note = DRUMS[drum];
    if (note === undefined) throw new Error(`Loop ${loop.id}: unknown drum "${drum}"`);
    const characters = [...pattern.replaceAll("|", "")];
    if (characters.length !== steps.length) {
      throw new Error(
        `Loop ${loop.id}: ${drum} has ${characters.length} steps, expected ${steps.length}`,
      );
    }
    characters.forEach((character, i) => {
      if (character === ".") return;
      const velocity = VELOCITY[character];
      if (!velocity) throw new Error(`Loop ${loop.id}: unknown hit "${character}" in ${drum}`);
      steps[i].push({ note, velocity });
    });
  }
  return steps;
}
