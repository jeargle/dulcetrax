# MIDI library choice

Research for [issue #1](https://github.com/jeargle/dulcetrax/issues/1): pick a
JavaScript (or wasm) library that plays MIDI through a web browser, is
polyphonic, and has an open license.

Checked December 2026 against the npm registry and each project's README.

## Recommendation

**Use [spessasynth_lib](https://github.com/spessasus/spessasynth_lib)
(Apache-2.0) as the sound engine.**

It is a full SoundFont (SF2/SF3/DLS) MIDI synthesizer that runs in an
AudioWorklet, so audio rendering stays off the main thread. It fits the
planned issues well:

| Need | How spessasynth_lib covers it |
| --- | --- |
| Polyphonic chords (#2, #4) | `noteOn(channel, note, velocity)` per chord tone; many voices per channel |
| Sustain while a key is held, live key/register changes (#3) | Real MIDI semantics: `noteOn` on keydown, `noteOff(channel, note)` on keyup, so a held chord can be re-voiced note by note |
| Instrument selection (#5) | `programChange(channel, program)` picks any of the 128 General MIDI instruments from one sound bank |
| Later: play/record `.mid` files | Built-in MIDI file reader/writer and sequencer |

Minimal setup:

```js
import { WorkletSynthesizer } from "spessasynth_lib";

const context = new AudioContext();
await context.audioWorklet.addModule("/spessasynth_processor.min.js"); // shipped in spessasynth_lib/dist
const synth = new WorkletSynthesizer(context);
const bank = await (await fetch("/GeneralUser.sf3")).arrayBuffer();
await synth.soundBankManager.addSoundBank(bank, "main");

synth.programChange(0, 0);                              // Acoustic Grand Piano
for (const n of [60, 64, 67]) synth.noteOn(0, n, 100);  // C major triad
// ...later
for (const n of [60, 64, 67]) synth.noteOff(0, n);
```

Other facts: actively maintained (v4.4.13, released 2026-12-07), written in
TypeScript with full types, and its only dependency is its sibling
`spessasynth_core` (same author, same license).

**Catch:** it does not ship a sound bank, so we have to host one. The usual
choice is GeneralUser GS (the bank the SpessaSynth demo uses; free-use
license, about 30 MB as SF2 and much smaller as SF3). Another option is
FluidR3_GM. Pick one when working on #5 and check its license text then.

## Runner-up: smplr (MIT)

[smplr](https://github.com/danigb/smplr) is a small sample player
(v1.3.0, 2026-11-30, no dependencies). `Soundfont(context, { instrument: "marimba" })`
loads one General MIDI instrument at a time from pre-rendered samples, and
`start()` returns a handle you can `stop()`, so it is polyphonic and handles
held chords fine. It also has a good sampled grand piano.

It is the simpler choice if we only ever want a handful of instruments. The
drawbacks: no MIDI messages (no program change, pitch bend, channels), each
instrument is a separate download from a third-party CDN, and the default
sample sets (from `midi-js-soundfonts`) are CC-BY 3.0 or CC-BY-SA 3.0, which
need attribution.

## Other options considered

| Library | License | Polyphonic | Why not first choice |
| --- | --- | --- | --- |
| [js-synthesizer](https://github.com/jet2jet/js-synthesizer) (FluidSynth compiled to wasm) | BSD-3-Clause wrapper, **LGPL-2.1** wasm core | Yes | The wasm option. Very accurate FluidSynth engine, but heavier, not an ES module (script tags or `require`), and the LGPL core adds obligations. spessasynth gives the same SF2 playback in plain TS. |
| [Tone.js](https://github.com/Tonejs/Tone.js) | MIT | Yes (`PolySynth`) | Excellent for synthesized sounds and scheduling, but no General MIDI instrument set. Last release 15.1.22 (2025-04). Worth adding later for synth sounds or effects. |
| [WEBMIDI.js](https://github.com/djipco/webmidi) | Apache-2.0 | n/a | Makes no sound. It talks to external MIDI hardware through the Web MIDI API. Useful later for plugging in a MIDI keyboard (not supported in Safari). spessasynth_lib can also output to Web MIDI ports. |
| [WebAudioFont](https://github.com/surikov/webaudiofont) | **GPL-3.0** | Yes | Copyleft license; last release 2022. |
| [soundfont-player](https://github.com/danigb/soundfont-player), [MIDI.js](https://github.com/mudcube/MIDI.js) | MIT | Yes | Unmaintained (last releases 2020 and 2016). smplr replaces soundfont-player. |
| [@tonejs/midi](https://github.com/Tonejs/Midi) | MIT | n/a | Only parses MIDI files; makes no sound. |

## Notes

- Browsers only start audio after a user gesture, so create or `resume()` the
  `AudioContext` on the first button press.
- "Web MIDI" (hardware I/O) and "playing MIDI in the browser" (synthesis) are
  separate problems. This choice covers synthesis; hardware input can be added
  later with spessasynth's Web MIDI support or WEBMIDI.js.
