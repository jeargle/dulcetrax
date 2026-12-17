// A grid of buttons, one per instrument. Exactly one is selected at a time.

export function createInstrumentPicker(container, { instruments, selectedId, onSelect }) {
  const buttons = new Map();

  for (const instrument of instruments) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "instrument";
    button.textContent = instrument.name;
    button.dataset.instrument = instrument.id;
    button.title = `General MIDI program ${instrument.program + 1}`;
    button.addEventListener("click", () => {
      select(instrument.id);
      onSelect(instrument);
    });
    buttons.set(instrument.id, button);
    container.append(button);
  }

  function select(id) {
    for (const [buttonId, button] of buttons) {
      button.setAttribute("aria-pressed", String(buttonId === id));
    }
  }

  select(selectedId);
  return { select };
}
