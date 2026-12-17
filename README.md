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

Pick an instrument, then press and hold a note or chord to hear it. The
choice is remembered between visits.

## Code map

- `src/synth.js`: the sound engine, a small wrapper around
  [spessasynth_lib](https://github.com/spessasus/spessasynth_lib). GUIs call
  `noteOn`/`noteOff`, `chordOn`/`chordOff` and `setProgram` with MIDI numbers.
- `src/instruments.js`: the instrument list (General MIDI programs).
- `src/ui/`: GUI pieces. `hold.js` turns a button into a key that sounds while
  it is held down.

## Sounds

The sound bank is
[GeneralUser GS](https://www.schristiancollins.com/generaluser) v2.0.3 by
S. Christian Collins, in the compressed SF3 form that the SpessaSynth project
distributes. `scripts/fetch-soundbank.mjs` downloads it from a pinned commit
of the SpessaSynth repository and checks its SHA-256. Its license is in
`public/soundbanks/GeneralUser-GS-LICENSE.txt`: free to use, modify and
redistribute, and its author asks that sites host their own copy rather than
link to his downloads.
