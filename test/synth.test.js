import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("spessasynth_lib", () => ({ WorkletSynthesizer: class {} }));
const { Synth } = await import("../src/synth.js");

function fakes() {
  const calls = [];
  const context = {
    state: "suspended",
    destination: { name: "destination" },
    audioWorklet: { addModule: vi.fn(async () => {}) },
    resume: vi.fn(async function () {
      this.state = "running";
    }),
  };
  const synthesizer = {
    isReady: Promise.resolve(),
    soundBankManager: { addSoundBank: vi.fn(async () => {}) },
    connect: vi.fn(),
    programChange: (...args) => calls.push(["programChange", ...args]),
    controllerChange: (...args) => calls.push(["controllerChange", ...args]),
    noteOn: (...args) => calls.push(["noteOn", ...args]),
    noteOff: (...args) => calls.push(["noteOff", ...args]),
  };
  const bank = new ArrayBuffer(4);
  const fetch = vi.fn(async () => ({ ok: true, arrayBuffer: async () => bank }));
  const synth = new Synth({
    soundBankUrl: "/bank.sf3",
    processorUrl: "/processor.js",
    createContext: () => context,
    createSynthesizer: () => synthesizer,
    fetch,
  });
  return { synth, context, synthesizer, fetch, bank, calls };
}

describe("Synth", () => {
  let f;
  beforeEach(() => {
    f = fakes();
  });

  it("loads the worklet and sound bank once", async () => {
    await Promise.all([f.synth.load(), f.synth.load()]);
    expect(f.context.audioWorklet.addModule).toHaveBeenCalledOnce();
    expect(f.context.audioWorklet.addModule).toHaveBeenCalledWith("/processor.js");
    expect(f.fetch).toHaveBeenCalledOnce();
    expect(f.synthesizer.soundBankManager.addSoundBank).toHaveBeenCalledWith(f.bank, "main");
    expect(f.synthesizer.connect).toHaveBeenCalledWith(f.context.destination);
    expect(f.synth.isLoaded).toBe(true);
  });

  it("applies a program chosen before loading", async () => {
    f.synth.setProgram(48);
    expect(f.calls).toEqual([]);
    await f.synth.load();
    expect(f.calls).toContainEqual(["programChange", 0, 48]);
  });

  it("changes program immediately once loaded", async () => {
    await f.synth.load();
    f.synth.setProgram(19);
    expect(f.calls.at(-1)).toEqual(["programChange", 0, 19]);
    expect(f.synth.program).toBe(19);
  });

  it("rejects programs outside 0-127", () => {
    expect(() => f.synth.setProgram(128)).toThrow(RangeError);
    expect(() => f.synth.setProgram(-1)).toThrow(RangeError);
    expect(() => f.synth.setProgram(1.5)).toThrow(RangeError);
  });

  it("ignores notes until loaded", () => {
    expect(f.synth.noteOn(60)).toBe(false);
    f.synth.noteOff(60);
    expect(f.calls).toEqual([]);
  });

  it("plays and releases chords", async () => {
    await f.synth.load();
    f.calls.length = 0;
    expect(f.synth.chordOn([60, 64, 67], 90)).toBe(true);
    f.synth.chordOff([60, 64, 67]);
    expect(f.calls).toEqual([
      ["noteOn", 0, 60, 90],
      ["noteOn", 0, 64, 90],
      ["noteOn", 0, 67, 90],
      ["noteOff", 0, 60],
      ["noteOff", 0, 64],
      ["noteOff", 0, 67],
    ]);
  });

  it("releases only notes that are sounding", async () => {
    await f.synth.load();
    f.calls.length = 0;
    f.synth.noteOn(60);
    f.synth.noteOff(60);
    f.synth.noteOff(60);
    f.synth.noteOff(62);
    expect(f.calls.filter(([type]) => type === "noteOff")).toEqual([["noteOff", 0, 60]]);
  });

  it("keeps a shared note sounding until every holder releases it", async () => {
    await f.synth.load();
    f.calls.length = 0;
    f.synth.chordOn([60, 64, 67]); // C major
    f.synth.chordOn([57, 60, 64]); // A minor shares C and E
    f.synth.chordOff([60, 64, 67]);
    expect(f.calls.filter(([type]) => type === "noteOff")).toEqual([
      // Striking C and E again for the second chord.
      ["noteOff", 0, 60],
      ["noteOff", 0, 64],
      // Releasing C major stops only G.
      ["noteOff", 0, 67],
    ]);
    expect([...f.synth.sounding.keys()].sort()).toEqual([57, 60, 64]);
    f.synth.chordOff([57, 60, 64]);
    expect(f.synth.sounding.size).toBe(0);
  });

  it("releases everything with allNotesOff", async () => {
    await f.synth.load();
    f.synth.chordOn([60, 64, 67]);
    f.calls.length = 0;
    f.synth.allNotesOff();
    expect(f.calls.map(([, , note]) => note).sort()).toEqual([60, 64, 67]);
    expect(f.synth.sounding.size).toBe(0);
  });

  it("resumes a suspended context", async () => {
    await f.synth.load();
    await f.synth.resume();
    await f.synth.resume();
    expect(f.context.resume).toHaveBeenCalledOnce();
  });

  it("reports a failed sound bank download and can retry", async () => {
    f.fetch.mockResolvedValueOnce({ ok: false, status: 404 });
    await expect(f.synth.load()).rejects.toThrow(/404/);
    expect(f.synth.isLoaded).toBe(false);
    await f.synth.load();
    expect(f.synth.isLoaded).toBe(true);
  });

  it("plays drums on the percussion channel at a given time", async () => {
    expect(f.synth.drumHit(76, 90, 1.5)).toBe(false);
    await f.synth.load();
    f.calls.length = 0;
    expect(f.synth.drumHit(76, 90, 1.5)).toBe(true);
    expect(f.calls).toEqual([
      ["noteOn", 9, 76, 90, { time: 1.5 }],
      ["noteOff", 9, 76, { time: 1.55 }],
    ]);
  });

  it("leaves drums alone when releasing all notes", async () => {
    await f.synth.load();
    f.synth.noteOn(60);
    f.synth.drumHit(76, 90, 1.5);
    f.calls.length = 0;
    f.synth.allNotesOff();
    expect(f.calls).toEqual([["noteOff", 0, 60]]);
  });

  it("applies a drum volume chosen before or after loading", async () => {
    f.synth.setDrumVolume(64);
    await f.synth.load();
    expect(f.calls).toContainEqual(["controllerChange", 9, 7, 64]);
    f.synth.setDrumVolume(20);
    expect(f.calls.at(-1)).toEqual(["controllerChange", 9, 7, 20]);
  });
});
