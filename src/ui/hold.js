// Make a button act like a key: press() when the pointer goes down on it and
// release() when the pointer comes up, leaves the page, or is cancelled.

export function holdable(button, { press, release }) {
  let held = false;

  const down = (event) => {
    if (event.button !== 0 || held) return;
    held = true;
    button.setPointerCapture?.(event.pointerId);
    button.classList.add("is-held");
    press();
  };
  const up = () => {
    if (!held) return;
    held = false;
    button.classList.remove("is-held");
    release();
  };

  button.addEventListener("pointerdown", down);
  button.addEventListener("pointerup", up);
  button.addEventListener("pointercancel", up);
  button.addEventListener("lostpointercapture", up);
  // Keyboard users: Space/Enter press the button and hold while held down.
  button.addEventListener("keydown", (event) => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat && !held) {
      event.preventDefault();
      held = true;
      button.classList.add("is-held");
      press();
    }
  });
  button.addEventListener("keyup", (event) => {
    if (event.key === " " || event.key === "Enter") up();
  });
  button.addEventListener("blur", up);
}
