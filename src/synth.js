// Sound engine for dulcetrax: a thin wrapper around spessasynth_lib.
//
// The GUI talks to this class only, in MIDI note numbers (60 = middle C).
// It loads the sound bank, keeps the selected instrument, and remembers which
// notes are sounding so they can all be released.

import { WorkletSynthesizer } from "spessasynth_lib";

const CHANNEL = 0;
export const DEFAULT_VELOCITY = 100;

export class Synth {
  /**
   * @param {object} options
   * @param {string} options.soundBankUrl  URL of an SF2/SF3/DLS sound bank.
   * @param {string} options.processorUrl  URL of spessasynth_processor.min.js.
   * @param {() => AudioContext} [options.createContext]  For tests.
   * @param {(ctx: AudioContext) => object} [options.createSynthesizer]  For tests.
   * @param {typeof fetch} [options.fetch]  For tests.
   */
  constructor({
    soundBankUrl,
    processorUrl,
    createContext = () => new AudioContext(),
    createSynthesizer = (context) => new WorkletSynthesizer(context),
    fetch: fetchFn = (...args) => fetch(...args),
  }) {
    this.soundBankUrl = soundBankUrl;
    this.processorUrl = processorUrl;
    this.createContext = createContext;
    this.createSynthesizer = createSynthesizer;
    this.fetch = fetchFn;

    this.context = null;
    this.synthesizer = null;
    this.program = 0;
    this.sounding = new Set();
    this.loading = null;
  }

  /** True once the sound bank is loaded and notes can play. */
  get isLoaded() {
    return this.synthesizer !== null;
  }

  /**
   * Create the audio graph and load the sound bank. Safe to call more than
   * once; every call returns the same promise. The AudioContext may start
   * suspended until a user gesture, so call resume() from an input handler.
   */
  load() {
    if (!this.loading) {
      this.loading = this.#load().catch((error) => {
        this.loading = null;
        throw error;
      });
    }
    return this.loading;
  }

  async #load() {
    const context = this.createContext();
    const [, soundBank] = await Promise.all([
      context.audioWorklet.addModule(this.processorUrl),
      this.#fetchSoundBank(),
    ]);
    const synthesizer = this.createSynthesizer(context);
    await synthesizer.soundBankManager.addSoundBank(soundBank, "main");
    await synthesizer.isReady;
    synthesizer.connect(context.destination);
    synthesizer.programChange(CHANNEL, this.program);

    this.context = context;
    this.synthesizer = synthesizer;
  }

  async #fetchSoundBank() {
    const response = await this.fetch(this.soundBankUrl);
    if (!response.ok) {
      throw new Error(`Could not load sound bank (${response.status} ${this.soundBankUrl})`);
    }
    return response.arrayBuffer();
  }

  /** Resume audio after a user gesture. Browsers block sound until one. */
  async resume() {
    if (this.context && this.context.state !== "running") {
      await this.context.resume();
    }
  }

  /**
   * Select a General MIDI program (0-127) for the notes that follow.
   * Notes already sounding keep their instrument until released.
   */
  setProgram(program) {
    if (!Number.isInteger(program) || program < 0 || program > 127) {
      throw new RangeError(`MIDI program must be an integer 0-127, got ${program}`);
    }
    this.program = program;
    this.synthesizer?.programChange(CHANNEL, program);
  }

  /** Start a note. Returns false if the sound bank has not loaded yet. */
  noteOn(note, velocity = DEFAULT_VELOCITY) {
    if (!this.synthesizer) return false;
    if (this.sounding.has(note)) this.synthesizer.noteOff(CHANNEL, note);
    this.synthesizer.noteOn(CHANNEL, note, velocity);
    this.sounding.add(note);
    return true;
  }

  /** Release a note. Releasing a note that is not sounding does nothing. */
  noteOff(note) {
    if (!this.synthesizer || !this.sounding.delete(note)) return;
    this.synthesizer.noteOff(CHANNEL, note);
  }

  /** Start every note of a chord. */
  chordOn(notes, velocity = DEFAULT_VELOCITY) {
    return notes.map((note) => this.noteOn(note, velocity)).every(Boolean);
  }

  /** Release every note of a chord. */
  chordOff(notes) {
    for (const note of notes) this.noteOff(note);
  }

  /** Release everything that is sounding. */
  allNotesOff() {
    for (const note of [...this.sounding]) this.noteOff(note);
  }
}
