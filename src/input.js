// Keyboard state tracked on window, so movement works no matter which element
// has focus (buttons steal focus from the game canvas when clicked).
const DIRECTIONS = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  // Physical key positions: WASD on QWERTY, ZQSD on AZERTY
  KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right",
};

const held = new Set();

addEventListener("keydown", (e) => {
  if (!DIRECTIONS[e.code] || e.ctrlKey || e.metaKey || e.altKey) return;
  held.add(e.code);
});
addEventListener("keyup", (e) => held.delete(e.code));
addEventListener("blur", clearHeldKeys);

export function clearHeldKeys() {
  held.clear();
}

export function getKeyboardDirection() {
  const active = new Set([...held].map((code) => DIRECTIONS[code]));
  return {
    x: Number(active.has("right")) - Number(active.has("left")),
    y: Number(active.has("down")) - Number(active.has("up")),
  };
}

// Press on the canvas, release anywhere: a dialogue can open under the pointer,
// in which case the canvas itself never hears about the release.
let pointerHeld = false;
document.getElementById("game").addEventListener("pointerdown", (e) => {
  if (e.button === 0) pointerHeld = true;
});
for (const type of ["pointerup", "pointercancel", "blur"]) {
  addEventListener(type, () => (pointerHeld = false));
}

export function isPointerHeld() {
  return pointerHeld;
}
