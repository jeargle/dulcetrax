# dulcetrax
playground of mellifluousness

## Running it

```sh
npm install
npm run dev     # local dev server
npm test        # unit tests
npm run build   # static site in dist/
```

`npm run dev` and `npm run build` first download the sound bank (8.4 MB)
into `public/soundbanks/` if it isn't there yet. It is not kept in git.

CI (`.github/workflows/ci.yml`) runs the tests and the build on every pull
request and push to `main`. Pushes to `main` also publish `dist/` to GitHub
Pages once the repository's Pages source is set to "GitHub Actions".

Pick an instrument from the list on the left; it is always there. The
music-playing GUIs are panels that you turn on and off from the Panels bar
at the top. The first panel, "Major & minor triads", has a key selector, an
octave register selector (default: the octave starting at middle C) and a
button for each major (I-VII) and minor (i-vii) triad: press and hold one to
hear it. The second panel, "Scale triads" (#15), has the same controls and
two rows of chords on the same tonic: the triads of the major scale
(I ii iii IV V vi vii°) on top and those of the natural minor scale
(i ii° III iv v VI VII) below, so in C the top I is C major and the bottom i
is C minor. The third panel, "Hexatonic cycles" (#4), shows the four
hexatonic cycles as circles of six chords named by key (C Cm Ab G#m E Em,
and so on). Each step around a circle swaps between a major triad and its
parallel minor or moves one note by a semitone, the chord straight across is
the hexatonic pole, and the four circles hold all 24 major and minor triads.
Its chords are in root position and it has only a register selector. The
panels share the key and the register. The instrument, the
open panels, the key and the register are remembered between visits.

The bar under the header plays a beat behind whatever else you do. It starts
as a click track (#18), a metronome with the same click on every beat. Turn it
on and off with Play/Stop and make it faster or slower with −/+ or the slider
(40-240 BPM). It keeps going when you close panels, change instruments or
switch to another window.

The "Drum loops" panel (#19) swaps the click for one of nine drum loops, each
marked with its time signature and number of measures: rock, four on the
floor, funk, hip-hop, shuffle, bossa nova, waltz, jazz waltz and slow blues.
One loop is selected at a time. If the beat is playing, the new loop comes in
at the next bar line, at the same tempo; in 6/8 the tempo counts dotted
quarters. The loop, tempo and volume are remembered; the beat itself is always
off when the page opens.

You can also play from the computer keyboard, laid out like Ableton Live's
Computer MIDI Keyboard. The home row `A`–`'` plays the white keys from C and
the row above (`W E T Y U O P`) the black keys; `Z`/`X` move the octave down
and up, and `C`/`V` step the velocity down and up. For the triad panels, `1`–`7`
play the top row of chords in the current key and `Shift`+`1`–`7` the bottom
row, in whichever triad panel you opened or clicked last; `Shift` plus a note key picks the key (`Shift`+`G` is G). Notes
and chords sound while their key is held, and changing the key or octave
while a chord is held moves it at once. Keys are matched by position, so the
layout is the same on non-QWERTY keyboards.

## Code map

- `src/synth.js`: the sound engine, a small wrapper around
  [spessasynth_lib](https://github.com/spessasus/spessasynth_lib). GUIs call
  `noteOn`/`noteOff`, `chordOn`/`chordOff` and `setProgram` with MIDI numbers.
  `drumHit` plays percussion on its own channel.
- `src/instruments.js`: the instrument list (General MIDI programs).
- `src/loops.js`: the drum loops as plain data, with the click track as a
  one-measure loop. Add a loop by adding an entry to `LOOPS`: each drum gets a
  string with one character per step (`X` accent, `x` normal, `o` soft, `.`
  rest). The tests check that it fills its measures.
- `src/loopPlayer.js`: plays a loop by scheduling its hits on the audio clock.
  `tickWorker.js` is its timer, in a Web Worker so that background tabs keep
  time.
- `src/keyboard.js`: the computer-keyboard controls (#3).
- `src/theory.js`: keys, roman-numeral triads and registers, as pure
  functions that return MIDI note numbers.
- `src/ui/`: GUI pieces. `panels.js` is the toggleable panel system: add a
  new GUI by adding an `{ id, title, create(body) }` entry in `main.js`.
  `triadPanel.js` draws both triad panels (#2 and #15) from a chord list in
  `theory.js`; `hexatonicPanel.js` draws the hexatonic cycles (#4).
  `transport.js` is the bar that plays the beat (#18) and `loopPanel.js` the
  list of drum loops (#19).
  `controls.js` and `chordHolds.js` hold what they share. `hold.js` turns a button into a
  key that sounds while it is held down.

## Sounds

The sound bank is
[GeneralUser GS](https://www.schristiancollins.com/generaluser) v2.0.3 by
S. Christian Collins, in the compressed SF3 form that the SpessaSynth project
distributes. `scripts/fetch-soundbank.mjs` downloads it from a pinned commit
of the SpessaSynth repository and checks its SHA-256. Its license is in
`public/soundbanks/GeneralUser-GS-LICENSE.txt`: free to use, modify and
redistribute, and its author asks that sites host their own copy rather than
link to his downloads.
