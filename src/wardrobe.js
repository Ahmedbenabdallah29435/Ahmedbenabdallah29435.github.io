import { outfits } from "./constants.js";
import { openDialog } from "./dialogs.js";
import { onLanguage, t } from "./i18n.js";

const STORAGE_KEY = "outfit";
const UNLOCKED_KEY = "unlockedOutfits";
const list = document.getElementById("wardrobe-list");
const menuHero = document.getElementById("menu-hero");

const unlocked = new Set((localStorage.getItem(UNLOCKED_KEY) ?? "").split(","));
const isLocked = ({ id, secret }) => Boolean(secret) && !unlocked.has(id);

const saved = outfits.findIndex((o) => o.id === localStorage.getItem(STORAGE_KEY) && !isLocked(o));
let currentIndex = Math.max(0, saved);
let onChange = null;

export const getOutfit = () => outfits[currentIndex].id;

// Returns true the first time a secret outfit is earned
export function unlockOutfit(id) {
  if (unlocked.has(id)) return false;
  unlocked.add(id);
  localStorage.setItem(UNLOCKED_KEY, [...unlocked].filter(Boolean).join(","));
  render();
  return true;
}

const buttons = outfits.map((outfit, index) => {
  const button = document.createElement("button");
  button.className = "outfit";
  button.style.setProperty("--row", index);
  const preview = document.createElement("span");
  preview.className = "hero-sprite";
  const name = document.createElement("span");
  button.append(preview, name);
  button.addEventListener("click", () => {
    if (index === currentIndex || isLocked(outfit)) return;
    currentIndex = index;
    localStorage.setItem(STORAGE_KEY, outfit.id);
    render();
    onChange?.();
  });
  list.append(button);
  return button;
});

function render() {
  buttons.forEach((button, i) => {
    const { id } = outfits[i];
    const locked = isLocked(outfits[i]);
    button.setAttribute("aria-pressed", i === currentIndex);
    button.setAttribute("aria-disabled", locked);
    button.lastChild.textContent = locked ? `🔒 ${t(`outfitHints.${id}`)}` : t(`outfits.${id}`);
  });
  menuHero.style.setProperty("--row", currentIndex);
}
onLanguage(render);

export function openWardrobe(handlers) {
  onChange = handlers.onChange;
  openDialog("wardrobe", handlers.onClosed);
  buttons[currentIndex].focus();
}
