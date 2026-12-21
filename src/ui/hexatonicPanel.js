// The hexatonic cycles panel (#4): the four cycles of six triads, each drawn
// as a circle of buttons going C, Cm, Ab, Abm, E, Em clockwise from the top.
// Neighbours are one P or L move apart (two notes stay, one moves a
// semitone), and the chord straight across is the hexatonic pole. Chords are
// named by key and played in root position. Hold a button to sound its chord;
// changing the register while a chord is held moves it at once.

import { holdable } from "./hold.js";
import { row, registerSelector } from "./controls.js";
import { createChordHolds } from "./chordHolds.js";
import { DEFAULT_VELOCITY } from "../synth.js";
import {
  HEXATONIC_CYCLES,
  clampRegister,
  keyedTriadNotes,
  displayName,
  spokenName,
} from "../theory.js";

/**
 * @param {HTMLElement} body
 * @param {object} options
 * @param {import("../synth.js").Synth} options.synth
 * @param {number} options.register     Initial register (0 = middle C).
 * @param {() => number} [options.getVelocity]  Velocity for new chords.
 * @param {(register: number) => void} [options.onRegisterChange]
 * @returns {{ setRegister: (register: number) => void, readonly register: number }}
 */
export function createHexatonicPanel(
  body,
  { synth, register, getVelocity = () => DEFAULT_VELOCITY, onRegisterChange },
) {
  const state = { register: clampRegister(register) };
  const holds = createChordHolds({
    synth,
    notesFor: (chord) => keyedTriadNotes(chord, state.register),
    getVelocity,
  });

  const registerRow = row("Register");
  const renderRegister = registerSelector(registerRow.controls, {
    step: (delta) => setRegister(state.register + delta),
    describe: (octave) => `Chord roots are in octave ${octave}, from C${octave} up (middle C is C4)`,
  });

  const cycles = document.createElement("div");
  cycles.className = "hexatonic-cycles";
  for (const cycle of HEXATONIC_CYCLES) {
    const circle = document.createElement("div");
    circle.className = "hexatonic-cycle";
    circle.dataset.cycle = cycle.id;
    circle.setAttribute("role", "group");
    circle.setAttribute("aria-label", `Hexatonic cycle on ${cycle.roots.map(spokenName).join(", ")}`);

    const centre = document.createElement("span");
    centre.className = "hexatonic-roots";
    centre.setAttribute("aria-hidden", "true");
    centre.textContent = cycle.roots.map(displayName).join(" · ");
    circle.append(centre);

    cycle.chords.forEach((chord, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `hexatonic-chord hexatonic-chord--${chord.quality}`;
      button.style.setProperty("--position", String(index));
      button.dataset.chord = chord.id;
      button.textContent = displayName(chord.name);
      button.setAttribute("aria-label", `${spokenName(chord.name.replace(/m$/, ""))} ${chord.quality}`);
      let release = () => {};
      holdable(button, {
        press: () => {
          release = holds.press(chord, button);
        },
        release: () => release(),
      });
      circle.append(button);
    });
    cycles.append(circle);
  }

  body.append(registerRow.element, cycles);

  function setRegister(value) {
    const clamped = clampRegister(value);
    if (clamped === state.register) return;
    state.register = clamped;
    holds.retune();
    render();
    onRegisterChange?.(state.register);
  }

  function render() {
    renderRegister(state.register);
  }

  render();

  return {
    setRegister,
    get register() {
      return state.register;
    },
  };
}
