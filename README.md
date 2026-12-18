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
hear it. The instrument, the open panels, the key and the register are
remembered between visits.

## Code map

- `src/synth.js`: the sound engine, a small wrapper around
  [spessasynth_lib](https://github.com/spessasus/spessasynth_lib). GUIs call
  `noteOn`/`noteOff`, `chordOn`/`chordOff` and `setProgram` with MIDI numbers.
- `src/instruments.js`: the instrument list (General MIDI programs).
- `src/theory.js`: keys, roman-numeral triads and registers, as pure
  functions that return MIDI note numbers.
- `src/ui/`: GUI pieces. `panels.js` is the toggleable panel system: add a
  new GUI by adding an `{ id, title, create(body) }` entry in `main.js`.
  `triadPanel.js` is the triad panel (#2). `hold.js` turns a button into a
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
