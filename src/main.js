import processorUrl from "spessasynth_lib/dist/spessasynth_processor.min.js?url";
import { Synth, DEFAULT_VELOCITY } from "./synth.js";
import { INSTRUMENTS, DEFAULT_INSTRUMENT, findInstrument } from "./instruments.js";
import { createInstrumentPicker } from "./ui/instrumentPicker.js";
import { createPanels } from "./ui/panels.js";
import { createTriadPanel } from "./ui/triadPanel.js";
import { createHexatonicPanel } from "./ui/hexatonicPanel.js";
import { createTransport } from "./ui/transport.js";
import { LoopPlayer, clampTempo } from "./loopPlayer.js";
import { LOOPS, DEFAULT_LOOP, findLoop } from "./loops.js";
import { createLoopPanel } from "./ui/loopPanel.js";
import { createKeyboard, stepVelocity } from "./keyboard.js";
import {
  KEYS,
  ROMAN_CHORDS,
  SCALE_CHORDS,
  DEFAULT_KEY,
  DEFAULT_REGISTER,
  clampRegister,
  findKey,
  registerOctave,
  tonic,
} from "./theory.js";
import "./style.css";

const STORAGE_KEY = "dulcetrax.instrument";
const PANELS_KEY = "dulcetrax.panels";
const TRIADS_KEY = "dulcetrax.triads";
const LOOP_KEY = "dulcetrax.loop";

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

const synth = new Synth({
  soundBankUrl: `${import.meta.env.BASE_URL}soundbanks/GeneralUser-GS.sf3`,
  processorUrl,
});

const status = document.getElementById("status");
const setStatus = (text) => {
  status.textContent = text;
};

let instrument = findInstrument(localStorage.getItem(STORAGE_KEY)) ?? DEFAULT_INSTRUMENT;
synth.setProgram(instrument.program);

createInstrumentPicker(document.getElementById("instruments"), {
  instruments: INSTRUMENTS,
  selectedId: instrument.id,
  onSelect(selected) {
    instrument = selected;
    synth.setProgram(selected.program);
    localStorage.setItem(STORAGE_KEY, selected.id);
    if (synth.isLoaded) setStatus(`Playing ${selected.name}`);
  },
});

// The click track (#18) and drum loops (#19). The beat plays behind everything
// else: closing panels or leaving the window does not stop it. The loop, tempo
// and volume are remembered, but the beat is always off when the page opens.
const savedLoop = readJson(LOOP_KEY, {});
const loopState = {
  id: (findLoop(savedLoop.id) ?? DEFAULT_LOOP).id,
  tempo: clampTempo(savedLoop.tempo),
  volume: Number.isFinite(savedLoop.volume) ? Math.min(100, Math.max(0, savedLoop.volume)) : 100,
};
const saveLoop = () => localStorage.setItem(LOOP_KEY, JSON.stringify(loopState));
const applyDrumVolume = () => synth.setDrumVolume(Math.round((loopState.volume / 100) * 127));
applyDrumVolume();

const loopPlayer = new LoopPlayer({
  loop: findLoop(loopState.id),
  tempo: loopState.tempo,
  now: () => synth.currentTime,
  hit: (note, loudness, time) => synth.drumHit(note, loudness, time),
});

const transport = createTransport(document.getElementById("transport"), {
  loop: findLoop(loopState.id),
  tempo: loopState.tempo,
  volume: loopState.volume,
  onPlay(playing) {
    if (playing) loopPlayer.start();
    else loopPlayer.stop();
  },
  onTempo(tempo) {
    loopState.tempo = tempo;
    loopPlayer.setTempo(tempo);
    saveLoop();
  },
  onVolume(volume) {
    loopState.volume = volume;
    applyDrumVolume();
    saveLoop();
  },
});

// Key and register are shared by the triad panels and the computer keyboard,
// so they live here. Until a panel has been opened, keyboard changes are made
// here and the panel picks them up when it is created.
const savedTriads = readJson(TRIADS_KEY, {});
const triadState = {
  key: findKey(savedTriads.key) ?? DEFAULT_KEY,
  register: clampRegister(savedTriads.register ?? DEFAULT_REGISTER),
};
let velocity = DEFAULT_VELOCITY;

// The chord panels, by panel id, once created. `chords` is what they show.
const CHORD_PANELS = [
  {
    id: "triads",
    title: "Major & minor triads",
    chords: ROMAN_CHORDS,
    rowLabels: { major: "Major", minor: "Minor" },
  },
  {
    id: "scale-triads",
    title: "Scale triads",
    chords: SCALE_CHORDS,
    rowLabels: { major: "Major scale", minor: "Minor scale" },
  },
];
const chordPanels = new Map();
// The chord panel that the 1-7 keys play: the one opened or pressed last.
let activeChordPanel = null;
const isChordPanel = (id) => CHORD_PANELS.some((p) => p.id === id);
// The hexatonic cycles panel (#4), once created. It shares the register.
let hexatonicPanel = null;

// Called whenever a panel or the keyboard changes the key or register: keep
// every chord panel in step (setKey and setRegister do nothing if unchanged).
function triadsChanged({ key, register }) {
  triadState.key = key;
  triadState.register = register;
  localStorage.setItem(TRIADS_KEY, JSON.stringify({ key: key.id, register }));
  for (const panel of chordPanels.values()) {
    panel.setKey(key);
    panel.setRegister(register);
  }
  hexatonicPanel?.setRegister(register);
  renderKeyboardStatus();
}

function setKey(key) {
  triadsChanged({ ...triadState, key });
}

function setRegister(register) {
  triadsChanged({ ...triadState, register: clampRegister(register) });
}

const initiallyOpen = readJson(PANELS_KEY, ["triads"]);
let openPanels = [];

const panels = createPanels({
  toolbar: document.getElementById("panel-toggles"),
  container: document.getElementById("panels"),
  open: initiallyOpen,
  panels: CHORD_PANELS.map(({ id, title, chords, rowLabels }) => ({
    id,
    title,
    create: (body) =>
      chordPanels.set(
        id,
        createTriadPanel(body, {
          synth,
          chords,
          rowLabels,
          key: triadState.key,
          register: triadState.register,
          getVelocity: () => velocity,
          onChange: triadsChanged,
          onPress: () => {
            activeChordPanel = id;
          },
        }),
      ),
  })).concat({
    id: "hexatonic",
    title: "Hexatonic cycles",
    create: (body) => {
      hexatonicPanel = createHexatonicPanel(body, {
        synth,
        register: triadState.register,
        getVelocity: () => velocity,
        onRegisterChange: setRegister,
      });
    },
  }, {
    id: "loops",
    title: "Drum loops",
    create: (body) =>
      createLoopPanel(body, {
        loops: LOOPS,
        selectedId: loopState.id,
        onSelect(loop) {
          loopState.id = loop.id;
          loopPlayer.setLoop(loop);
          transport.setLoop(loop);
          saveLoop();
        },
      }),
  }),
  onChange(openIds) {
    // A panel closed mid-chord must not leave notes ringing.
    keyboard.releaseAll();
    synth.allNotesOff();
    localStorage.setItem(PANELS_KEY, JSON.stringify(openIds));
    const opened = openIds.find((id) => !openPanels.includes(id) && isChordPanel(id));
    openPanels = openIds;
    if (opened) activeChordPanel = opened;
    else if (!openIds.includes(activeChordPanel)) activeChordPanel = openIds.find(isChordPanel) ?? null;
  },
});
openPanels = panels.openIds();
activeChordPanel = openPanels.find(isChordPanel) ?? null;

// Computer-keyboard controls (#3), Ableton style. See keyboard.js.
const keyboard = createKeyboard({
  handlers: {
    note(offset) {
      const note = tonic(DEFAULT_KEY, triadState.register) + offset;
      synth.noteOn(note, velocity);
      return () => synth.noteOff(note);
    },
    chord(degree, row) {
      const panel = chordPanels.get(activeChordPanel);
      if (!panel || !panels.isOpen(activeChordPanel)) return null;
      const { chords } = CHORD_PANELS.find((p) => p.id === activeChordPanel);
      return panel.pressChord(chords.find((c) => c.degree === degree && c.row === row));
    },
    key(pc) {
      setKey(KEYS.find((k) => k.pc === pc));
    },
    octave(delta) {
      setRegister(triadState.register + delta);
    },
    velocity(delta) {
      velocity = stepVelocity(velocity, delta);
      renderKeyboardStatus();
    },
  },
});

function renderKeyboardStatus() {
  document.getElementById("keyboard-octave").textContent = `C${registerOctave(triadState.register)}`;
  document.getElementById("keyboard-velocity").textContent = String(velocity);
}
renderKeyboardStatus();

// Browsers keep audio muted until the first user gesture.
for (const type of ["pointerdown", "keydown"]) {
  window.addEventListener(type, () => synth.resume(), { capture: true });
}
window.addEventListener("blur", () => {
  keyboard.releaseAll();
  synth.allNotesOff();
});

setStatus("Loading sounds…");
synth.load().then(
  () => {
    setStatus(`Playing ${instrument.name}`);
    transport.enable();
  },
  (error) => {
    console.error(error);
    setStatus(`Could not load sounds: ${error.message}`);
  },
);

// Handy for poking at the synth from the browser console.
window.dulcetrax = { synth, loopPlayer };
