// The bar that plays the click track (#18) or the drum loop chosen in the drum
// loops panel (#19). It is always on the page, not in a panel, because the beat
// plays behind whichever panels are open.

import { describeLoop } from "../loops.js";
import { TEMPO_MIN, TEMPO_MAX, clampTempo } from "../loopPlayer.js";

/**
 * @param {HTMLElement} container
 * @param {object} options
 * @param {object} options.loop  The selected loop, from loops.js.
 * @param {number} options.tempo  Beats per minute.
 * @param {number} options.volume  0-100.
 * @param {(playing: boolean) => void} options.onPlay
 * @param {(tempo: number) => void} options.onTempo
 * @param {(volume: number) => void} options.onVolume
 */
export function createTransport(container, { loop, tempo, volume, onPlay, onTempo, onVolume }) {
  let playing = false;

  const loopName = document.createElement("span");
  loopName.className = "loop-name";
  const loopDetails = document.createElement("span");
  loopDetails.className = "loop-details";
  const loopLabel = document.createElement("div");
  loopLabel.className = "transport-loop";
  loopLabel.append(loopName, loopDetails);

  const play = document.createElement("button");
  play.type = "button";
  play.className = "transport-play";
  play.disabled = true;
  play.addEventListener("click", () => {
    playing = !playing;
    renderPlay();
    onPlay(playing);
  });

  const slower = stepButton("−", "Slower", -1);
  const faster = stepButton("+", "Faster", 1);
  const tempoSlider = slider("Tempo", TEMPO_MIN, TEMPO_MAX, (value) => setTempo(value));
  const readout = document.createElement("output");
  readout.className = "transport-tempo";
  const tempoGroup = group("Tempo", slower, tempoSlider, faster, readout);

  const volumeSlider = slider("Drum volume", 0, 100, onVolume);
  volumeSlider.value = volume;
  const volumeLabel = document.createElement("span");
  volumeLabel.className = "transport-label";
  volumeLabel.textContent = "Volume";
  const volumeGroup = group("Volume", volumeLabel, volumeSlider);

  container.append(play, loopLabel, tempoGroup, volumeGroup);

  function stepButton(text, name, delta) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "register-step";
    button.textContent = text;
    button.setAttribute("aria-label", name);
    button.addEventListener("click", () => setTempo(tempo + delta));
    return button;
  }

  function setTempo(value) {
    tempo = clampTempo(value);
    renderTempo();
    onTempo(tempo);
  }

  function renderTempo() {
    tempoSlider.value = tempo;
    readout.textContent = `${tempo} BPM`;
    slower.disabled = tempo <= TEMPO_MIN;
    faster.disabled = tempo >= TEMPO_MAX;
  }

  function renderPlay() {
    play.textContent = playing ? "■ Stop" : "▶ Play";
    play.classList.toggle("is-playing", playing);
  }

  function setLoop({ name, ...rest }) {
    loopName.textContent = name;
    loopDetails.textContent = describeLoop(rest);
  }

  setLoop(loop);
  renderTempo();
  renderPlay();

  return {
    /** Show which loop is selected. */
    setLoop,
    /** Allow Play once the sounds have loaded. */
    enable() {
      play.disabled = false;
    },
  };
}

function group(label, ...children) {
  const element = document.createElement("div");
  element.className = "transport-group";
  element.setAttribute("role", "group");
  element.setAttribute("aria-label", label);
  element.append(...children);
  return element;
}

function slider(label, min, max, onInput) {
  const input = document.createElement("input");
  input.type = "range";
  input.min = min;
  input.max = max;
  input.setAttribute("aria-label", label);
  input.addEventListener("input", () => onInput(input.valueAsNumber));
  return input;
}
