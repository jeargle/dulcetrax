// Pieces shared by the chord panels: labelled rows and the register selector.

import { REGISTER_MIN, REGISTER_MAX, registerOctave } from "../theory.js";

/** A labelled row of a panel. Put its controls in `controls`. */
export function row(label) {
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

/**
 * Octave down/up buttons and a label, added to `controls`. `step(delta)` is
 * called with -1 or +1; call the returned render(register) to show a register.
 */
export function registerSelector(controls, { step, describe }) {
  const down = document.createElement("button");
  down.type = "button";
  down.className = "register-step";
  down.textContent = "◀";
  down.setAttribute("aria-label", "Down an octave");
  down.addEventListener("click", () => step(-1));
  const label = document.createElement("output");
  label.className = "register-label";
  label.setAttribute("aria-live", "polite");
  const up = document.createElement("button");
  up.type = "button";
  up.className = "register-step";
  up.textContent = "▶";
  up.setAttribute("aria-label", "Up an octave");
  up.addEventListener("click", () => step(1));
  controls.append(down, label, up);

  return function render(register) {
    const octave = registerOctave(register);
    label.textContent = `Octave ${octave}`;
    label.title = describe(octave);
    down.disabled = register <= REGISTER_MIN;
    up.disabled = register >= REGISTER_MAX;
  };
}
