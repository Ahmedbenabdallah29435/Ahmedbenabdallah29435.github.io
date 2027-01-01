import { clearHeldKeys } from "./input.js";
import { t } from "./i18n.js";
import { projects } from "./constants.js";

// Opens one of the <dialog class="game-dialog"> windows of index.html
export function openDialog(id, onClosed) {
  const dialog = document.getElementById(id);
  dialog.addEventListener(
    "close",
    () => {
      clearHeldKeys();
      onClosed?.();
    },
    { once: true }
  );
  dialog.showModal();
  return dialog;
}

for (const button of document.querySelectorAll("[data-close]")) {
  button.addEventListener("click", () => button.closest("dialog").close());
}

export function openProject(index, onClosed) {
  const { title, text } = t("projects")[index];
  document.getElementById("project-title").textContent = title;
  document.getElementById("project-text").textContent = text;
  document.getElementById("project-link").href = projects[index].url;
  document.getElementById("project-picture").style.setProperty("--frame", index);
  document.getElementById("project-tags").replaceChildren(
    ...projects[index].tags.map((tag) => {
      const item = document.createElement("li");
      item.textContent = tag;
      return item;
    })
  );
  openDialog("project", onClosed);
}

const toast = document.getElementById("toast");
let toastTimer = 0;

export function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3200);
}
