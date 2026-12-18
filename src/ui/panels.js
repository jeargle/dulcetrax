// Music-playing GUIs live in panels that can be turned on and off.
//
// Each panel is described by { id, title, create(body) }. create() is called
// the first time the panel is shown and fills `body` with the panel's UI.
// A hidden panel keeps its DOM and state, so turning it back on is instant.
// The toggles live in `toolbar`; which panels are open is remembered.

export function createPanels({ toolbar, container, panels, open, onChange }) {
  const entries = new Map();

  for (const panel of panels) {
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "panel-toggle";
    toggle.textContent = panel.title;
    toggle.dataset.panel = panel.id;
    toggle.setAttribute("aria-controls", `panel-${panel.id}`);
    toggle.addEventListener("click", () => setOpen(panel.id, !isOpen(panel.id)));
    toolbar.append(toggle);

    const section = document.createElement("section");
    section.className = "panel";
    section.id = `panel-${panel.id}`;
    section.dataset.panel = panel.id;
    section.setAttribute("aria-labelledby", `panel-${panel.id}-title`);
    section.hidden = true;

    const header = document.createElement("header");
    header.className = "panel-header";
    const title = document.createElement("h2");
    title.id = `panel-${panel.id}-title`;
    title.textContent = panel.title;
    const close = document.createElement("button");
    close.type = "button";
    close.className = "panel-close";
    close.textContent = "×";
    close.setAttribute("aria-label", `Close ${panel.title}`);
    close.addEventListener("click", () => setOpen(panel.id, false));
    header.append(title, close);

    const body = document.createElement("div");
    body.className = "panel-body";
    section.append(header, body);
    container.append(section);

    entries.set(panel.id, { panel, toggle, section, body, created: false });
  }

  function isOpen(id) {
    return entries.get(id)?.section.hidden === false;
  }

  function setOpen(id, value, { silent = false } = {}) {
    const entry = entries.get(id);
    if (!entry) return;
    if (value && !entry.created) {
      entry.panel.create(entry.body);
      entry.created = true;
    }
    entry.section.hidden = !value;
    entry.toggle.setAttribute("aria-pressed", String(value));
    if (!silent) onChange?.(openIds());
  }

  function openIds() {
    return [...entries.keys()].filter(isOpen);
  }

  for (const id of entries.keys()) {
    setOpen(id, Array.isArray(open) && open.includes(id), { silent: true });
  }

  return { isOpen, setOpen, openIds };
}
