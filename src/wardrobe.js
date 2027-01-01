import { outfits } from "./constants.js";

const STORAGE_KEY = "outfit";
const dialog = document.getElementById("wardrobe");
const list = document.getElementById("wardrobe-list");
const menuHero = document.getElementById("menu-hero");

const saved = outfits.findIndex(({ id }) => id === localStorage.getItem(STORAGE_KEY));
let currentIndex = Math.max(0, saved);
let onChange = null;
let onClosed = null;

export const getOutfit = () => outfits[currentIndex].id;

const buttons = outfits.map(({ name }, index) => {
  const button = document.createElement("button");
  button.className = "outfit";
  button.style.setProperty("--row", index);
  const preview = document.createElement("span");
  preview.className = "hero-sprite";
  button.append(preview, name);
  button.addEventListener("click", () => {
    if (index === currentIndex) return;
    currentIndex = index;
    localStorage.setItem(STORAGE_KEY, outfits[index].id);
    render();
    onChange?.();
  });
  list.append(button);
  return button;
});

function render() {
  buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === currentIndex));
  menuHero.style.setProperty("--row", currentIndex);
}
render();

export function openWardrobe(handlers) {
  ({ onChange, onClosed } = handlers);
  dialog.showModal();
  buttons[currentIndex].focus();
}

document.getElementById("wardrobe-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => onClosed?.());
