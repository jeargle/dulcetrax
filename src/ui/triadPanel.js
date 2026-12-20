// Panels of triads by roman numeral, in a chosen key and register: #2 (a
// major and a minor triad on each degree of the major scale) and #15 (the
// triads of the major and of the minor scale). Both have two rows of seven. Hold a chord button (or its key, see keyboard.js) to sound
// the chord. Changing the key or register while a chord is held moves the
// held chord to the new key or register straight away.

import { holdable } from "./hold.js";
import { DEFAULT_VELOCITY } from "../synth.js";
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
 * @param {object[]} [options.chords]  Chords to show, from theory.js; each
 *   goes in the row named by its `row`. Defaults to ROMAN_CHORDS (#2).
 * @param {{major: string, minor: string}} [options.rowLabels]
 * @param {object} options.key          Initial key, from KEYS.
 * @param {number} options.register     Initial register (0 = middle C).
 * @param {() => number} [options.getVelocity]  Velocity for new chords.
 * @param {(state: {key: object, register: number}) => void} [options.onChange]
 * @param {() => void} [options.onPress]  Called when a chord button is pressed.
 * @returns {{
 *   pressChord: (chord: object) => () => void,
 *   setKey: (key: object) => void,
 *   setRegister: (register: number) => void,
 *   readonly key: object,
 *   readonly register: number,
 * }}
 */
export function createTriadPanel(
  body,
  {
    synth,
    chords = ROMAN_CHORDS,
    rowLabels = { major: "Major", minor: "Minor" },
    key,
    register,
    getVelocity = () => DEFAULT_VELOCITY,
    onChange,
    onPress,
  },
) {
  const state = { key, register: clampRegister(register) };
  // Every chord being held, by pointer or key: { chord, button, notes }.
  const holds = new Set();

  // Key selector.
  const keyRow = row("Key");
  const keyButtons = new Map();
  for (const k of KEYS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "key-choice";
    button.textContent = k.label;
    button.dataset.key = k.id;
    button.addEventListener("click", () => setKey(k));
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

  // Chord buttons: the "major" row on top, the "minor" row below.
  const chordRows = { major: row(rowLabels.major), minor: row(rowLabels.minor) };
  const chordButtons = [];
  const buttonFor = new Map();
  for (const chord of chords) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `triad triad--${chord.quality}`;
    button.dataset.numeral = chord.numeral;
    const numeral = document.createElement("span");
    numeral.className = "triad-numeral";
    numeral.textContent = chord.numeral;
    const name = document.createElement("span");
    name.className = "triad-name";
    const shortcut = document.createElement("kbd");
    shortcut.className = "triad-key";
    shortcut.textContent = `${chord.row === "minor" ? "⇧" : ""}${chord.degree + 1}`;
    button.append(numeral, name, shortcut);

    let release = () => {};
    holdable(button, {
      press: () => {
        onPress?.();
        release = pressChord(chord);
      },
      release: () => release(),
    });
    chordButtons.push({ chord, button, name, shortcut });
    buttonFor.set(chord, button);
    chordRows[chord.row].controls.append(button);
  }

  body.append(keyRow.element, registerRow.element, chordRows.major.element, chordRows.minor.element);

  /** Start a chord. Returns the function that releases it. */
  function pressChord(chord) {
    const hold = { chord, button: buttonFor.get(chord), notes: chordNotes(chord, state.key, state.register) };
    holds.add(hold);
    hold.button.classList.add("is-held");
    synth.chordOn(hold.notes, getVelocity());
    return () => {
      if (!holds.delete(hold)) return;
      synth.chordOff(hold.notes);
      // The button may also be held some other way (pointer and key at once).
      const stillHeld = [...holds].some((other) => other.button === hold.button);
      hold.button.classList.toggle("is-held", stillHeld);
    };
  }

  /** Move every held chord to the current key and register. */
  function retune() {
    for (const hold of holds) {
      const notes = chordNotes(hold.chord, state.key, state.register);
      // Notes the old and new chord share keep ringing.
      synth.chordOn(notes.filter((note) => !hold.notes.includes(note)), getVelocity());
      synth.chordOff(hold.notes.filter((note) => !notes.includes(note)));
      hold.notes = notes;
    }
  }

  function setKey(value) {
    if (value === state.key) return;
    state.key = value;
    retune();
    render();
  }

  function setRegister(value) {
    const clamped = clampRegister(value);
    if (clamped === state.register) return;
    state.register = clamped;
    retune();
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
    for (const { chord, button, name, shortcut } of chordButtons) {
      name.textContent = chordName(chord, state.key);
      button.setAttribute("aria-label", `${chord.numeral}, ${name.textContent}`);
      button.setAttribute("aria-keyshortcuts", shortcut.textContent.replace("⇧", "Shift+"));
    }
    onChange?.({ key: state.key, register: state.register });
  }

  render();

  return {
    pressChord,
    setKey,
    setRegister,
    get key() {
      return state.key;
    },
    get register() {
      return state.register;
    },
  };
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
