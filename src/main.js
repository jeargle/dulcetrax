import processorUrl from "spessasynth_lib/dist/spessasynth_processor.min.js?url";
import { Synth } from "./synth.js";
import { INSTRUMENTS, DEFAULT_INSTRUMENT, findInstrument } from "./instruments.js";
import { createInstrumentPicker } from "./ui/instrumentPicker.js";
import { createPanels } from "./ui/panels.js";
import { createTriadPanel } from "./ui/triadPanel.js";
import { DEFAULT_KEY, DEFAULT_REGISTER, findKey } from "./theory.js";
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

const triadSettings = readJson(TRIADS_KEY, {});

createPanels({
  toolbar: document.getElementById("panel-toggles"),
  container: document.getElementById("panels"),
  open: readJson(PANELS_KEY, ["triads"]),
  panels: [
    {
      id: "triads",
      title: "Major & minor triads",
      create: (body) =>
        createTriadPanel(body, {
          synth,
          key: findKey(triadSettings.key) ?? DEFAULT_KEY,
          register: triadSettings.register ?? DEFAULT_REGISTER,
          onChange: ({ key, register }) =>
            localStorage.setItem(TRIADS_KEY, JSON.stringify({ key: key.id, register })),
        }),
    },
  ],
  onChange(openIds) {
    // A panel closed mid-chord must not leave notes ringing.
    synth.allNotesOff();
    localStorage.setItem(PANELS_KEY, JSON.stringify(openIds));
  },
});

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
