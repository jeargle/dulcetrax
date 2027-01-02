// Drum loops (#19), as plain data. The click track (#18) is the simplest one.
//
// A loop has:
//   id, name       unique id and display name
//   timeSignature  [beats, unit], such as [4, 4]
//   measures       how many measures before it repeats
//   beatsPerMeasure, stepsPerBeat
//                  the grid. The tempo counts these beats: quarter notes, or
//                  dotted quarters in 6/8. Swung loops use 3 steps per beat.
//   level          optional, 0-1: scales every hit, to even out loud loops so
//                  that the drums sit behind the chords
//   pattern        drum name (see DRUMS) -> one character per step:
//                  "X" accent, "x" normal, "o" soft, "." rest.
//                  "|" may be used between measures and is ignored.

/** Drum name -> General MIDI percussion note. */
export const DRUMS = Object.freeze({
  // Made for metronomes. It is in GS and GM2 drum kits, and unlike the wood
  // blocks it sits in the middle of the stereo field.
  metronomeClick: 33,
  kick: 36,
  snare: 38,
  clap: 39,
  closedHat: 42,
  pedalHat: 44,
  openHat: 46,
  ride: 51,
  claves: 75,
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
      metronomeClick: "X...X...X...X...",
    },
  },
  {
    id: "rock",
    name: "Rock",
    timeSignature: [4, 4],
    measures: 2,
    beatsPerMeasure: 4,
    stepsPerBeat: 4,
    level: 0.8,
    pattern: {
      closedHat: "x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.",
      snare: "....X.......X...|....X.......X..o",
      kick: "X.......X.x.....|X.....x.X.......",
    },
  },
  {
    id: "four-on-the-floor",
    name: "Four on the floor",
    timeSignature: [4, 4],
    measures: 1,
    beatsPerMeasure: 4,
    stepsPerBeat: 4,
    level: 0.7,
    pattern: {
      closedHat: "o..oo..oo..oo..o",
      openHat: "..x...x...x...x.",
      clap: "....X.......X...",
      kick: "X...X...X...X...",
    },
  },
  {
    id: "funk",
    name: "Funk",
    timeSignature: [4, 4],
    measures: 2,
    beatsPerMeasure: 4,
    stepsPerBeat: 4,
    level: 0.8,
    pattern: {
      closedHat: "xoxoxoxoxoxoxoxo|xoxoxoxoxoxoxo..",
      openHat: "................|..............x.",
      snare: "....X..o.o..X...|....X..o.o..X..o",
      kick: "X.x.......x..x..|X.x....x..x.....",
    },
  },
  {
    id: "hip-hop",
    name: "Hip-hop",
    timeSignature: [4, 4],
    measures: 2,
    beatsPerMeasure: 4,
    stepsPerBeat: 4,
    level: 0.8,
    pattern: {
      closedHat: "x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.",
      snare: "....X.......X...|....X.......X...",
      kick: "X......x..x.....|X.x....x..x.....",
    },
  },
  {
    id: "shuffle",
    name: "Shuffle",
    timeSignature: [4, 4],
    measures: 2,
    beatsPerMeasure: 4,
    stepsPerBeat: 3,
    level: 0.8,
    pattern: {
      closedHat: "x.xx.xx.xx.x|x.xx.xx.xx.x",
      snare: "...X.....X..|...X.....X.o",
      kick: "X.....X.....|X....xX.....",
    },
  },
  {
    id: "bossa-nova",
    name: "Bossa nova",
    timeSignature: [4, 4],
    measures: 2,
    beatsPerMeasure: 4,
    stepsPerBeat: 4,
    pattern: {
      closedHat: "x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.",
      claves: "X.....x.....x...|....x.....x.....",
      kick: "x.....o.x.....o.|x.....o.x.....o.",
    },
  },
  {
    id: "waltz",
    name: "Waltz",
    timeSignature: [3, 4],
    measures: 1,
    beatsPerMeasure: 3,
    stepsPerBeat: 4,
    level: 0.8,
    pattern: {
      closedHat: "x.o.x.o.x.o.",
      snare: "....x...x...",
      kick: "X...........",
    },
  },
  {
    id: "jazz-waltz",
    name: "Jazz waltz",
    timeSignature: [3, 4],
    measures: 2,
    beatsPerMeasure: 3,
    stepsPerBeat: 3,
    pattern: {
      ride: "X..x.xx..|X..x.xx..",
      pedalHat: "...x.....|...x.....",
      snare: ".........|........o",
      kick: "x........|x....o...",
    },
  },
  {
    id: "slow-blues",
    name: "Slow blues",
    timeSignature: [6, 8],
    measures: 2,
    beatsPerMeasure: 2,
    stepsPerBeat: 3,
    level: 0.8,
    pattern: {
      closedHat: "xxxxxx|xxxxxx",
      snare: "...X..|...X..",
      kick: "X.....|X....x",
    },
  },
]);

export const DEFAULT_LOOP = LOOPS[0];

/** Look up a loop by id. Returns undefined for unknown ids. */
export function findLoop(id) {
  return LOOPS.find((loop) => loop.id === id);
}

/** A loop's time signature and length, such as "4/4 · 2 measures". */
export function describeLoop({ timeSignature, measures }) {
  return `${timeSignature.join("/")} · ${measures} ${measures === 1 ? "measure" : "measures"}`;
}

/** How many steps a loop has before it repeats. */
export function stepCount({ measures, beatsPerMeasure, stepsPerBeat }) {
  return measures * beatsPerMeasure * stepsPerBeat;
}

/** The hits of a loop: one array of { note, velocity } for every step. */
export function loopSteps(loop) {
  const { level = 1 } = loop;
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
      steps[i].push({ note, velocity: Math.round(velocity * level) });
    });
  }
  return steps;
}
