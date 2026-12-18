import processorUrl from "spessasynth_lib/dist/spessasynth_processor.min.js?url";
import { Synth, DEFAULT_VELOCITY } from "./synth.js";
import { INSTRUMENTS, DEFAULT_INSTRUMENT, findInstrument } from "./instruments.js";
import { createInstrumentPicker } from "./ui/instrumentPicker.js";
import { createPanels } from "./ui/panels.js";
import { createTriadPanel } from "./ui/triadPanel.js";
import { createKeyboard, stepVelocity } from "./keyboard.js";
import {
  KEYS,
  ROMAN_CHORDS,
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

// Key and register are shared by the triad panel and the computer keyboard,
// so they live here. Until the panel has been opened, keyboard changes are
// made here and the panel picks them up when it is created.
const savedTriads = readJson(TRIADS_KEY, {});
const triadState = {
  key: findKey(savedTriads.key) ?? DEFAULT_KEY,
  register: clampRegister(savedTriads.register ?? DEFAULT_REGISTER),
};
let triadPanel = null;
let velocity = DEFAULT_VELOCITY;

function triadsChanged({ key, register }) {
  triadState.key = key;
  triadState.register = register;
  localStorage.setItem(TRIADS_KEY, JSON.stringify({ key: key.id, register }));
  renderKeyboardStatus();
}

function setKey(key) {
  if (triadPanel) triadPanel.setKey(key);
  else triadsChanged({ ...triadState, key });
}

function setRegister(register) {
  if (triadPanel) triadPanel.setRegister(register);
  else triadsChanged({ ...triadState, register: clampRegister(register) });
}

const panels = createPanels({
  toolbar: document.getElementById("panel-toggles"),
  container: document.getElementById("panels"),
  open: readJson(PANELS_KEY, ["triads"]),
  panels: [
    {
      id: "triads",
      title: "Major & minor triads",
      create: (body) =>
        (triadPanel = createTriadPanel(body, {
          synth,
          key: triadState.key,
          register: triadState.register,
          getVelocity: () => velocity,
          onChange: triadsChanged,
        })),
    },
  ],
  onChange(openIds) {
    // A panel closed mid-chord must not leave notes ringing.
    keyboard.releaseAll();
    synth.allNotesOff();
    localStorage.setItem(PANELS_KEY, JSON.stringify(openIds));
  },
});

// Computer-keyboard controls (#3), Ableton style. See keyboard.js.
const keyboard = createKeyboard({
  handlers: {
    note(offset) {
      const note = tonic(DEFAULT_KEY, triadState.register) + offset;
      synth.noteOn(note, velocity);
      return () => synth.noteOff(note);
    },
    chord(degree, quality) {
      if (!triadPanel || !panels.isOpen("triads")) return null;
      const chord = ROMAN_CHORDS.find((c) => c.degree === degree && c.quality === quality);
      return triadPanel.pressChord(chord);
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
  () => setStatus(`Playing ${instrument.name}`),
  (error) => {
    console.error(error);
    setStatus(`Could not load sounds: ${error.message}`);
  },
);

// Handy for poking at the synth from the browser console.
window.dulcetrax = { synth };
