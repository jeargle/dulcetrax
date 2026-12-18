// Panel for issue #2: major and minor triads by roman numeral, in a chosen
// key and register. Hold a chord button to sound the chord.

import { holdable } from "./hold.js";
import {
  KEYS,
  ROMAN_CHORDS,
  REGISTER_MIN,
  REGISTER_MAX,
  clampRegister,
  registerOctave,
  chordNotes,
  chordName,
} from "../theory.js";

/**
 * @param {HTMLElement} body
 * @param {object} options
 * @param {import("../synth.js").Synth} options.synth
 * @param {object} options.key          Initial key, from KEYS.
 * @param {number} options.register     Initial register (0 = middle C).
 * @param {(state: {key: object, register: number}) => void} [options.onChange]
 */
export function createTriadPanel(body, { synth, key, register, onChange }) {
  const state = { key, register: clampRegister(register) };

  // Key selector.
  const keyRow = row("Key");
  const keyButtons = new Map();
  for (const k of KEYS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "key-choice";
    button.textContent = k.label;
    button.dataset.key = k.id;
    button.addEventListener("click", () => {
      state.key = k;
      render();
    });
    keyButtons.set(k.id, button);
    keyRow.controls.append(button);
  }

  // Register selector.
  const registerRow = row("Register");
  const down = document.createElement("button");
  down.type = "button";
  down.className = "register-step";
  down.textContent = "◀";
  down.setAttribute("aria-label", "Down an octave");
  down.addEventListener("click", () => setRegister(state.register - 1));
  const registerLabel = document.createElement("output");
  registerLabel.className = "register-label";
  registerLabel.setAttribute("aria-live", "polite");
  const up = document.createElement("button");
  up.type = "button";
  up.className = "register-step";
  up.textContent = "▶";
  up.setAttribute("aria-label", "Up an octave");
  up.addEventListener("click", () => setRegister(state.register + 1));
  registerRow.controls.append(down, registerLabel, up);

  // Chord buttons: one row of major, one of minor.
  const chordRows = { major: row("Major"), minor: row("Minor") };
  const chordButtons = [];
  for (const chord of ROMAN_CHORDS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `triad triad--${chord.quality}`;
    button.dataset.numeral = chord.numeral;
    const numeral = document.createElement("span");
    numeral.className = "triad-numeral";
    numeral.textContent = chord.numeral;
    const name = document.createElement("span");
    name.className = "triad-name";
    button.append(numeral, name);

    // Remember the notes pressed, so a key or register change while the
    // button is held still releases what is sounding.
    let sounding = [];
    holdable(button, {
      press: () => {
        sounding = chordNotes(chord, state.key, state.register);
        synth.chordOn(sounding);
      },
      release: () => synth.chordOff(sounding),
    });
    chordButtons.push({ chord, button, name });
    chordRows[chord.quality].controls.append(button);
  }

  body.append(keyRow.element, registerRow.element, chordRows.major.element, chordRows.minor.element);

  function setRegister(value) {
    state.register = clampRegister(value);
    render();
  }

  function render() {
    for (const [id, button] of keyButtons) {
      button.setAttribute("aria-pressed", String(id === state.key.id));
    }
    const octave = registerOctave(state.register);
    registerLabel.textContent = `Octave ${octave}`;
    registerLabel.title = `Chords start from the tonic in octave ${octave} (middle C is C4)`;
    down.disabled = state.register <= REGISTER_MIN;
    up.disabled = state.register >= REGISTER_MAX;
    for (const { chord, button, name } of chordButtons) {
      name.textContent = chordName(chord, state.key);
      button.setAttribute("aria-label", `${chord.numeral}, ${name.textContent}`);
    }
    onChange?.({ key: state.key, register: state.register });
  }

  render();
}

function row(label) {
  const element = document.createElement("div");
  element.className = "panel-row";
  const heading = document.createElement("span");
  heading.className = "panel-row-label";
  heading.textContent = label;
  const controls = document.createElement("div");
  controls.className = "panel-row-controls";
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", label);
  element.append(heading, controls);
  return { element, controls };
}
