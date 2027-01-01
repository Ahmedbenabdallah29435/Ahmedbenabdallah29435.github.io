import { texts } from "./texts.js";

const STORAGE_KEY = "language";
const saved = localStorage.getItem(STORAGE_KEY);
let language = texts[saved] ? saved : navigator.language?.startsWith("fr") ? "fr" : "en";
const listeners = [];

// t("skillFound", { name: "Java" }) or t("titles.pc")
export function t(path, values = {}) {
  const text = path.split(".").reduce((node, key) => node[key], texts[language]);
  return typeof text === "string" ? text.replace(/\{(\w+)\}/g, (_, key) => values[key]) : text;
}

// Runs now and again each time the language changes
export function onLanguage(listener) {
  listeners.push(listener);
  listener();
}

const toggle = document.getElementById("language-toggle");

function apply() {
  document.documentElement.lang = language;
  for (const el of document.querySelectorAll("[data-t]")) el.innerHTML = t(el.dataset.t);
  const other = language === "en" ? "fr" : "en";
  toggle.textContent = other === "fr" ? "Français" : "English";
  toggle.lang = other;
}

toggle.addEventListener("click", () => {
  language = language === "en" ? "fr" : "en";
  localStorage.setItem(STORAGE_KEY, language);
  apply();
  listeners.forEach((listener) => listener());
});

apply();
