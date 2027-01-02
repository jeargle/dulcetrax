// The drum loops panel (#19): one button per loop, marked with its time
// signature and length. Exactly one loop is selected at a time. Choosing one
// does not start it; Play/Stop in the transport bar does that.

import { describeLoop } from "../loops.js";

export function createLoopPanel(body, { loops, selectedId, onSelect }) {
  const buttons = new Map();
  const list = document.createElement("div");
  list.className = "loop-list";
  list.setAttribute("role", "group");
  list.setAttribute("aria-label", "Drum loop");

  for (const loop of loops) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "loop-choice";
    button.dataset.loop = loop.id;
    const name = document.createElement("span");
    name.className = "loop-name";
    name.textContent = loop.name;
    const details = document.createElement("span");
    details.className = "loop-details";
    details.textContent = describeLoop(loop);
    button.append(name, details);
    button.addEventListener("click", () => {
      select(loop.id);
      onSelect(loop);
    });
    buttons.set(loop.id, button);
    list.append(button);
  }
  body.append(list);

  function select(id) {
    for (const [buttonId, button] of buttons) {
      button.setAttribute("aria-pressed", String(buttonId === id));
    }
  }

  select(selectedId);
}
