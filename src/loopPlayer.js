// Plays a drum loop (see loops.js) over and over in the background.
//
// Timers in a browser are too jittery to play drums directly, so a timer only
// wakes the player up every so often, and each time it schedules the hits of
// the next moment at exact times on the audio clock.

import { loopSteps } from "./loops.js";

export const TEMPO_MIN = 40;
export const TEMPO_MAX = 240;
export const DEFAULT_TEMPO = 100;

/** How often the player wakes up, in milliseconds. */
export const TICK_MS = 25;
/** How far ahead of the audio clock hits are scheduled, in seconds. */
export const LOOKAHEAD = 0.1;
/** A hit later than this (in seconds) is skipped instead of played late. */
export const MAX_LATE = 0.03;

/** The nearest whole tempo in range, or the default if it isn't a number. */
export function clampTempo(tempo) {
  if (!Number.isFinite(tempo)) return DEFAULT_TEMPO;
  return Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, Math.round(tempo)));
}

/**
 * A repeating timer that runs in a Web Worker, because browsers slow the
 * page's own timers down to one a second while its tab is in the background.
 * Returns a function that stops it.
 */
export function workerTimer(callback, intervalMs) {
  const worker = new Worker(new URL("./tickWorker.js", import.meta.url), { type: "module" });
  worker.onmessage = callback;
  worker.postMessage(intervalMs);
  return () => {
    worker.onmessage = null;
    worker.terminate();
  };
}

export class LoopPlayer {
  #steps;
  #step = 0; // the next step to schedule
  #nextTime = 0; // when it plays, on the audio clock
  #lastTime = null; // when the step before it played, if there was one
  #stopTimer = null;
  #nextLoop = null; // takes over at the next bar line

  /**
   * @param {object} options
   * @param {object} options.loop  The loop to play, from loops.js.
   * @param {number} [options.tempo]  Beats per minute.
   * @param {() => number} options.now  The audio clock, in seconds.
   * @param {(note: number, velocity: number, time: number) => void} options.hit
   *   Play a drum at a time on the audio clock.
   * @param {(callback: () => void, intervalMs: number) => () => void} [options.startTimer]
   *   Call back repeatedly until the returned function is called. For tests.
   */
  constructor({ loop, tempo = DEFAULT_TEMPO, now, hit, startTimer = workerTimer }) {
    this.now = now;
    this.hit = hit;
    this.startTimer = startTimer;
    this.tempo = clampTempo(tempo);
    this.loop = loop;
    this.#steps = loopSteps(loop);
  }

  get isPlaying() {
    return this.#stopTimer !== null;
  }

  /** Start from the first beat. Does nothing if already playing. */
  start() {
    if (this.isPlaying) return;
    this.#step = 0;
    this.#lastTime = null;
    // A moment from now, so that the first hit isn't late.
    this.#nextTime = this.now() + 0.05;
    this.#stopTimer = this.startTimer(() => this.#schedule(), TICK_MS);
    this.#schedule();
  }

  stop() {
    this.#stopTimer?.();
    this.#stopTimer = null;
    if (this.#nextLoop) this.#switchTo(this.#nextLoop);
  }

  /** Change the tempo at once, keeping the place in the loop. */
  setTempo(tempo) {
    this.tempo = clampTempo(tempo);
    if (this.#lastTime !== null) this.#nextTime = this.#lastTime + this.#stepLength;
  }

  /** Change the loop. If playing, the new one starts at the next bar line. */
  setLoop(loop) {
    if (!this.isPlaying) this.#switchTo(loop);
    else this.#nextLoop = loop === this.loop ? null : loop;
  }

  #switchTo(loop) {
    this.#steps = loopSteps(loop);
    this.loop = loop;
    this.#step = 0;
    this.#nextLoop = null;
  }

  get #atBarLine() {
    return this.#step % (this.loop.beatsPerMeasure * this.loop.stepsPerBeat) === 0;
  }

  /** Seconds from one step to the next. */
  get #stepLength() {
    return 60 / this.tempo / this.loop.stepsPerBeat;
  }

  #schedule() {
    const now = this.now();
    while (this.#nextTime < now + LOOKAHEAD) {
      if (this.#nextLoop && this.#atBarLine) this.#switchTo(this.#nextLoop);
      // After a stall, keep counting but don't play the missed hits in a bunch.
      if (this.#nextTime >= now - MAX_LATE) {
        for (const { note, velocity } of this.#steps[this.#step]) {
          this.hit(note, velocity, this.#nextTime);
        }
      }
      this.#step = (this.#step + 1) % this.#steps.length;
      this.#lastTime = this.#nextTime;
      this.#nextTime += this.#stepLength;
    }
  }
}
