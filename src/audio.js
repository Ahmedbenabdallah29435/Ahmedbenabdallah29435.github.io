import { k } from "./kaboomCtx.js";
import { onLanguage, t } from "./i18n.js";

const volumes = { interaction: 1, door: 1, pickup: 0.35, meow: 0.3, step: 0.3, blip: 0.1 };

k.loadSound("background-music", "./sounds/background-music.mp3");
for (const name of Object.keys(volumes)) {
  const extension = ["interaction", "door"].includes(name) ? "mp3" : "wav";
  k.loadSound(name, `./sounds/${name}.${extension}`);
}

const toggle = document.getElementById("music-toggle");
let isOn = true;
let music = null; // created on the first click: browsers block sound before that

export function playSound(name, detune = 0) {
  if (isOn) k.play(name, { volume: volumes[name], detune });
}

export function startMusic() {
  music ??= k.play("background-music", { loop: true, volume: 0.5 });
  music.paused = !isOn;
}

function label() {
  toggle.textContent = isOn ? "🔊" : "🔇";
  toggle.title = t(isOn ? "mute" : "unmute");
  toggle.setAttribute("aria-label", toggle.title);
}

toggle.addEventListener("click", () => {
  isOn = !isOn;
  if (music) music.paused = !isOn;
  label();
});
onLanguage(label);
