// Computer-keyboard controls (#3), laid out like Ableton Live's Computer MIDI
// Keyboard:
//
//   W E   T Y U   O P          black keys
//  A S D F G H J K L ; '       white keys, from C in the current octave
//  Z X  octave down / up       C V  velocity down / up
//
// and, for the triad panels (the one opened or clicked last):
//
//   1-7          top-row chords (major I-VII, or the major scale)
//   Shift+1-7    bottom-row chords (minor i-vii, or the minor scale)
//   Shift+note   choose the key (Shift+A = C, Shift+W = C#/Db, ...)
//
// Keys are matched by KeyboardEvent.code, the physical key, so the layout is
// the same on QWERTY, AZERTY or Dvorak keyboards and Shift doesn't turn "1"
// into "!". Notes and chords sound for as long as their key is held down.

/** Semitones above C for each note key. */
export const NOTE_KEYS = Object.freeze({
  KeyA: 0,
  KeyW: 1,
  KeyS: 2,
  KeyE: 3,
  KeyD: 4,
  KeyF: 5,
  KeyT: 6,
  KeyG: 7,
  KeyY: 8,
  KeyH: 9,
  KeyU: 10,
  KeyJ: 11,
  KeyK: 12,
  KeyO: 13,
  KeyL: 14,
  KeyP: 15,
  Semicolon: 16,
  Quote: 17,
});

/** Scale degree (0 = I) for each chord key. */
export const CHORD_KEYS = Object.freeze({
  Digit1: 0,
  Digit2: 1,
  Digit3: 2,
  Digit4: 3,
  Digit5: 4,
  Digit6: 5,
  Digit7: 6,
});

/** Velocity steps for C and V. Ableton moves in steps of 20 up to 127. */
export const VELOCITIES = Object.freeze([1, 20, 40, 60, 80, 100, 120, 127]);

/** The next velocity step below (delta < 0) or above (delta > 0) `velocity`. */
export function stepVelocity(velocity, delta) {
  if (delta > 0) return VELOCITIES.find((v) => v > velocity) ?? VELOCITIES.at(-1);
  return VELOCITIES.findLast((v) => v < velocity) ?? VELOCITIES[0];
}

/**
 * What a keydown means, or null if it is not one of ours. Combinations with
 * Ctrl, Alt or Cmd are left to the browser.
 */
export function keyAction({ code, shiftKey = false, ctrlKey = false, altKey = false, metaKey = false }) {
  if (ctrlKey || altKey || metaKey) return null;
  if (code in NOTE_KEYS) {
    const offset = NOTE_KEYS[code];
    return shiftKey ? { type: "key", pc: offset % 12 } : { type: "note", offset };
  }
  if (code in CHORD_KEYS) {
    return { type: "chord", degree: CHORD_KEYS[code], quality: shiftKey ? "minor" : "major" };
  }
  if (shiftKey) return null;
  switch (code) {
    case "KeyZ":
      return { type: "octave", delta: -1 };
    case "KeyX":
      return { type: "octave", delta: 1 };
    case "KeyC":
      return { type: "velocity", delta: -1 };
    case "KeyV":
      return { type: "velocity", delta: 1 };
    default:
      return null;
  }
}

/** True when typing in this element should not play music. */
function isTextEntry(element) {
  if (!element) return false;
  if (element.isContentEditable) return true;
  if (element.tagName === "TEXTAREA" || element.tagName === "SELECT") return true;
  if (element.tagName !== "INPUT") return false;
  return !["button", "checkbox", "radio", "range", "color", "submit", "reset"].includes(element.type);
}

/**
 * Listen for the keys above on `target` and call the matching handler.
 * note() and chord() start sounding and return a function that stops the
 * sound when the key comes up (chord() may return null if no chord can play).
 *
 * @param {object} options
 * @param {EventTarget} [options.target]  Defaults to window.
 * @param {{
 *   note: (offset: number) => (() => void) | null,
 *   chord: (degree: number, quality: "major" | "minor") => (() => void) | null,
 *   key: (pc: number) => void,
 *   octave: (delta: number) => void,
 *   velocity: (delta: number) => void,
 * }} options.handlers
 * @returns {{ releaseAll: () => void, destroy: () => void }}
 */
export function createKeyboard({ target = window, handlers }) {
  // event.code -> release function, for every key that is held down.
  const held = new Map();

  const onKeyDown = (event) => {
    if (isTextEntry(event.target)) return;
    const action = keyAction(event);
    if (!action) return;
    event.preventDefault();
    // Auto-repeat, or a second keydown without a keyup in between.
    if (event.repeat || held.has(event.code)) return;

    switch (action.type) {
      case "note":
      case "chord": {
        const release =
          action.type === "note"
            ? handlers.note(action.offset)
            : handlers.chord(action.degree, action.quality);
        held.set(event.code, release ?? (() => {}));
        break;
      }
      case "key":
        handlers.key(action.pc);
        break;
      case "octave":
        handlers.octave(action.delta);
        break;
      case "velocity":
        handlers.velocity(action.delta);
        break;
    }
  };

  const onKeyUp = (event) => {
    const release = held.get(event.code);
    if (!release) return;
    held.delete(event.code);
    release();
  };

  // Keyups never arrive once the page loses focus, so let go of everything.
  const releaseAll = () => {
    const releases = [...held.values()];
    held.clear();
    for (const release of releases) release();
  };

  target.addEventListener("keydown", onKeyDown);
  target.addEventListener("keyup", onKeyUp);
  target.addEventListener("blur", releaseAll);

  return {
    releaseAll,
    destroy() {
      releaseAll();
      target.removeEventListener("keydown", onKeyDown);
      target.removeEventListener("keyup", onKeyUp);
      target.removeEventListener("blur", releaseAll);
    },
  };
}
