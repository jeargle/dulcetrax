import processorUrl from "spessasynth_lib/dist/spessasynth_processor.min.js?url";
import { Synth } from "./synth.js";
import { INSTRUMENTS, DEFAULT_INSTRUMENT, findInstrument } from "./instruments.js";
import { createInstrumentPicker } from "./ui/instrumentPicker.js";
import { createTestPad } from "./ui/testPad.js";
import "./style.css";

const STORAGE_KEY = "dulcetrax.instrument";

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

createTestPad(document.getElementById("notes"), document.getElementById("chords"), synth);

// Browsers keep audio muted until the first user gesture.
for (const type of ["pointerdown", "keydown"]) {
  window.addEventListener(type, () => synth.resume(), { capture: true });
}
window.addEventListener("blur", () => synth.allNotesOff());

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
