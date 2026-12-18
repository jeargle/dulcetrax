import { describe, expect, it, vi } from "vitest";
import { createKeyboard, keyAction, stepVelocity } from "../src/keyboard.js";

describe("keyAction", () => {
  it("maps the home row and the row above to a piano octave from C", () => {
    const offsets = ["KeyA", "KeyW", "KeyS", "KeyE", "KeyD", "KeyF", "KeyT", "KeyG", "KeyY", "KeyH", "KeyU", "KeyJ", "KeyK"].map(
      (code) => keyAction({ code }).offset,
    );
    expect(offsets).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(keyAction({ code: "Quote" })).toEqual({ type: "note", offset: 17 });
  });

  it("plays major chords on 1-7 and minor chords with Shift", () => {
    expect(keyAction({ code: "Digit1" })).toEqual({ type: "chord", degree: 0, quality: "major" });
    expect(keyAction({ code: "Digit7", shiftKey: true })).toEqual({
      type: "chord",
      degree: 6,
      quality: "minor",
    });
    expect(keyAction({ code: "Digit8" })).toBeNull();
  });

  it("picks the key with Shift and a note key", () => {
    expect(keyAction({ code: "KeyW", shiftKey: true })).toEqual({ type: "key", pc: 1 });
    expect(keyAction({ code: "KeyK", shiftKey: true })).toEqual({ type: "key", pc: 0 });
  });

  it("uses Z/X for octave and C/V for velocity", () => {
    expect(keyAction({ code: "KeyZ" })).toEqual({ type: "octave", delta: -1 });
    expect(keyAction({ code: "KeyX" })).toEqual({ type: "octave", delta: 1 });
    expect(keyAction({ code: "KeyC" })).toEqual({ type: "velocity", delta: -1 });
    expect(keyAction({ code: "KeyV" })).toEqual({ type: "velocity", delta: 1 });
  });

  it("leaves browser shortcuts alone", () => {
    expect(keyAction({ code: "KeyC", ctrlKey: true })).toBeNull();
    expect(keyAction({ code: "KeyV", metaKey: true })).toBeNull();
    expect(keyAction({ code: "Digit1", altKey: true })).toBeNull();
  });
});

describe("stepVelocity", () => {
  it("steps by 20 like Ableton and stops at 1 and 127", () => {
    expect(stepVelocity(100, 1)).toBe(120);
    expect(stepVelocity(120, 1)).toBe(127);
    expect(stepVelocity(127, 1)).toBe(127);
    expect(stepVelocity(100, -1)).toBe(80);
    expect(stepVelocity(20, -1)).toBe(1);
    expect(stepVelocity(1, -1)).toBe(1);
  });
});

function fakeTarget() {
  const listeners = {};
  return {
    addEventListener: (type, fn) => (listeners[type] = fn),
    removeEventListener: (type) => delete listeners[type],
    fire(type, init = {}) {
      const event = { target: init.target ?? null, repeat: false, preventDefault: vi.fn(), ...init };
      listeners[type]?.(event);
      return event;
    },
  };
}

function setup() {
  const target = fakeTarget();
  const released = [];
  const handlers = {
    note: vi.fn((offset) => () => released.push(`note ${offset}`)),
    chord: vi.fn((degree, quality) => () => released.push(`${quality} ${degree}`)),
    key: vi.fn(),
    octave: vi.fn(),
    velocity: vi.fn(),
  };
  const keyboard = createKeyboard({ target, handlers });
  return { target, released, handlers, keyboard };
}

describe("createKeyboard", () => {
  it("holds a chord until its key comes up, even if Shift is let go first", () => {
    const { target, released, handlers } = setup();
    target.fire("keydown", { code: "Digit2", shiftKey: true });
    expect(handlers.chord).toHaveBeenCalledWith(1, "minor");
    target.fire("keyup", { code: "ShiftLeft" });
    expect(released).toEqual([]);
    target.fire("keyup", { code: "Digit2" });
    expect(released).toEqual(["minor 1"]);
  });

  it("ignores auto-repeat", () => {
    const { target, handlers } = setup();
    target.fire("keydown", { code: "KeyA" });
    target.fire("keydown", { code: "KeyA", repeat: true });
    target.fire("keydown", { code: "KeyA" });
    expect(handlers.note).toHaveBeenCalledOnce();
  });

  it("changes octave and velocity while a chord is held", () => {
    const { target, released, handlers } = setup();
    target.fire("keydown", { code: "Digit1" });
    target.fire("keydown", { code: "KeyX" });
    target.fire("keydown", { code: "KeyV" });
    target.fire("keydown", { code: "KeyD", shiftKey: true });
    expect(handlers.octave).toHaveBeenCalledWith(1);
    expect(handlers.velocity).toHaveBeenCalledWith(1);
    expect(handlers.key).toHaveBeenCalledWith(4);
    expect(released).toEqual([]);
  });

  it("releases everything held when asked, e.g. on blur", () => {
    const { target, released } = setup();
    target.fire("keydown", { code: "KeyA" });
    target.fire("keydown", { code: "Digit5" });
    target.fire("blur");
    expect(released.sort()).toEqual(["major 4", "note 0"]);
    target.fire("keyup", { code: "KeyA" });
    expect(released).toHaveLength(2);
  });

  it("does not play while typing in a text field", () => {
    const { target, handlers } = setup();
    const event = target.fire("keydown", { code: "KeyA", target: { tagName: "INPUT", type: "text" } });
    expect(handlers.note).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it("lets other keys through", () => {
    const { target } = setup();
    expect(target.fire("keydown", { code: "Tab" }).preventDefault).not.toHaveBeenCalled();
    expect(target.fire("keydown", { code: "KeyA" }).preventDefault).toHaveBeenCalled();
  });
});
