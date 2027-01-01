import { playSound } from "./audio.js";

const CHARS_PER_SECOND = 90;

const dialogueUI = document.getElementById("textbox-container");
const textbox = document.getElementById("textbox");
const titleEl = document.getElementById("dialogue-title");
const dialogue = document.getElementById("dialogue");
const closeBtn = document.getElementById("close");

let current = null; // the open dialogue, if any

export function displayDialogue(title, html, onDisplayEnd) {
  titleEl.textContent = title;
  dialogue.innerHTML = html;
  dialogueUI.style.display = "block";
  textbox.scrollTop = 0;

  // Type into the existing text nodes so links are never half-written HTML
  const nodes = [];
  const walker = document.createTreeWalker(dialogue, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    nodes.push({ node: walker.currentNode, text: walker.currentNode.data });
  }
  const total = nodes.reduce((sum, n) => sum + n.text.length, 0);

  const show = (count) => {
    for (const { node, text } of nodes) {
      node.data = text.slice(0, Math.max(0, count));
      count -= text.length;
    }
  };

  const dialogueState = { typing: true, raf: 0, onDisplayEnd };
  dialogueState.finish = () => {
    cancelAnimationFrame(dialogueState.raf);
    dialogueState.typing = false;
    show(total);
  };
  current = dialogueState;

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    dialogueState.finish();
    return;
  }

  const startedAt = performance.now();
  let lastBlip = 0;
  const step = (now) => {
    const count = Math.floor(((now - startedAt) / 1000) * CHARS_PER_SECOND);
    if (count >= total) return dialogueState.finish();
    show(count);
    if (now - lastBlip > 75) {
      lastBlip = now;
      playSound("blip", Math.random() * 200 - 100);
    }
    dialogueState.raf = requestAnimationFrame(step);
  };
  show(0);
  dialogueState.raf = requestAnimationFrame(step);
}

export function closeDialogue() {
  if (!current) return;
  const { raf, onDisplayEnd } = current;
  cancelAnimationFrame(raf);
  current = null;
  dialogueUI.style.display = "none";
  dialogue.innerHTML = "";
  onDisplayEnd();
}

closeBtn.addEventListener("click", closeDialogue);

// Clicking the text reveals the rest of it straight away
textbox.addEventListener("click", (e) => {
  if (current?.typing && !e.target.closest("a, button")) current.finish();
});

// Enter / Space: finish typing first, then close. Escape always closes.
addEventListener("keydown", (e) => {
  if (!current || e.repeat) return;
  if (e.code === "Escape") {
    closeDialogue();
  } else if (e.code === "Enter" || e.code === "Space") {
    if (document.activeElement?.closest("#dialogue a")) return; // let links open
    e.preventDefault();
    if (current.typing) current.finish();
    else closeDialogue();
  }
});

export function setCamScale(k) {
  const resizeFactor = k.width() / k.height();
  if (resizeFactor < 1) {
    k.camScale(k.vec2(1));
  } else {
    k.camScale(k.vec2(1.5));
  }
}
