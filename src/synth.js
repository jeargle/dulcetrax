// Sound engine for dulcetrax: a thin wrapper around spessasynth_lib.
//
// The GUI talks to this class only, in MIDI note numbers (60 = middle C).
// It loads the sound bank, keeps the selected instrument, and remembers which
// notes are sounding so they can all be released. A note can be held by more
// than one thing at once (a chord and a single key, or two chords that share
// a note); it keeps sounding until every one of them has released it.

import { WorkletSynthesizer } from "spessasynth_lib";

const CHANNEL = 0;
// General MIDI plays percussion on channel 10, which is 9 counting from 0.
const DRUM_CHANNEL = 9;
const VOLUME_CONTROLLER = 7;
// Drums ring out by themselves, so a hit is released almost at once.
const DRUM_HIT_SECONDS = 0.05;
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
    this.drumVolume = 100;
    /** MIDI note -> how many holders are holding it. */
    this.sounding = new Map();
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
    synthesizer.controllerChange(DRUM_CHANNEL, VOLUME_CONTROLLER, this.drumVolume);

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

  /** The audio clock, in seconds. It stands still while audio is suspended. */
  get currentTime() {
    return this.context?.currentTime ?? 0;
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

  /**
   * Start a note, or strike it again if it is already sounding. Returns false
   * if the sound bank has not loaded yet.
   */
  noteOn(note, velocity = DEFAULT_VELOCITY) {
    if (!this.synthesizer) return false;
    const holders = this.sounding.get(note) ?? 0;
    if (holders > 0) this.synthesizer.noteOff(CHANNEL, note);
    this.synthesizer.noteOn(CHANNEL, note, velocity);
    this.sounding.set(note, holders + 1);
    return true;
  }

  /**
   * Release one hold on a note. The note stops once nothing holds it.
   * Releasing a note that is not sounding does nothing.
   */
  noteOff(note) {
    const holders = this.sounding.get(note);
    if (!this.synthesizer || !holders) return;
    if (holders > 1) {
      this.sounding.set(note, holders - 1);
      return;
    }
    this.sounding.delete(note);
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

  /**
   * Hit a drum (a General MIDI percussion note) at a time on the audio clock.
   * Hits are not held notes: allNotesOff() does not touch them.
   */
  drumHit(note, velocity = DEFAULT_VELOCITY, time = this.currentTime) {
    if (!this.synthesizer) return false;
    this.synthesizer.noteOn(DRUM_CHANNEL, note, velocity, { time });
    this.synthesizer.noteOff(DRUM_CHANNEL, note, { time: time + DRUM_HIT_SECONDS });
    return true;
  }

  /** Set the volume of the drums, 0-127, apart from the instrument's. */
  setDrumVolume(volume) {
    this.drumVolume = volume;
    this.synthesizer?.controllerChange(DRUM_CHANNEL, VOLUME_CONTROLLER, volume);
  }

  /** Release every held note. Drums are not held, so they play on. */
  allNotesOff() {
    if (!this.synthesizer) return;
    for (const note of this.sounding.keys()) this.synthesizer.noteOff(CHANNEL, note);
    this.sounding.clear();
  }
}
