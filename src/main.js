import { dialogueData, dialogueTitles, objectsToUnlock, outfits, scaleFactor } from "./constants.js";
import { k } from "./kaboomCtx.js";
import { clearHeldKeys, getKeyboardDirection, isPointerHeld } from "./input.js";
import { closeDialogue, displayDialogue, setCamScale } from "./utils.js";
import { getOutfit, openWardrobe } from "./wardrobe.js";

// hero.png: one row per outfit, 4 walking frames each for down, side and up
const heroAnims = {};
outfits.forEach(({ id }, row) => {
  ["down", "side", "up"].forEach((facing, i) => {
    const from = row * 12 + i * 4;
    heroAnims[`${id}-idle-${facing}`] = from;
    heroAnims[`${id}-walk-${facing}`] = { from, to: from + 3, loop: true, speed: 8 };
  });
});
k.loadSprite("hero", "./hero.png", { sliceX: 12, sliceY: outfits.length, anims: heroAnims });
k.loadSprite("wardrobe", "./wardrobe.png");

k.loadSprite("map", "./map.png");

k.setBackground(k.Color.fromHex("#a86434"));

// ============ DOM MENU ============
const menuEl = document.getElementById("menu");
const startBtn = document.getElementById("start-btn");
const portfolioBtn = document.getElementById("portfolio-btn");
const musicToggleBtn = document.getElementById("music-toggle");

const menuSub = document.getElementById("menu-sub");
const quest = document.getElementById("quest");

// 🎵 Music state — created lazily on the first user gesture (autoplay policy)
let music = null;
let isMusicOn = true;

function startMusic() {
  if (!music) {
    music = k.play("background-music", { loop: true, volume: 0.5 });
  }
  music.paused = !isMusicOn;
}

musicToggleBtn.addEventListener("click", () => {
  isMusicOn = !isMusicOn;
  if (music) music.paused = !isMusicOn;
  musicToggleBtn.textContent = isMusicOn ? "🔊" : "🔇";
  musicToggleBtn.title = isMusicOn ? "Mute music" : "Unmute music";
});

// 🌊 Liquid fluid background (WebGL) — skipped for reduced-motion users.
// Loaded on demand so three.js doesn't delay the menu and the game.
let liquidEther = null;
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  import("./liquidEther.js")
    .then(({ createLiquidEther }) => {
      liquidEther = createLiquidEther(document.querySelector(".menu-bg"), {
        colors: ["#5227FF", "#FF9FFC", "#B497CF"],
        mouseForce: 20,
        cursorSize: 100,
        isViscous: true,
        viscous: 30,
        // Lighter simulation on phones to save battery
        iterationsViscous: isTouch ? 16 : 32,
        iterationsPoisson: isTouch ? 16 : 32,
        resolution: isTouch ? 0.35 : 0.5,
        isBounce: false,
        autoDemo: true,
        autoSpeed: 0.5,
        autoIntensity: 2.2,
        takeoverDuration: 0.25,
        autoResumeDelay: 3000,
        autoRampDuration: 0.6,
      });
      if (menuEl.classList.contains("menu--hidden")) liquidEther.pause();
    })
    .catch((e) => console.warn("Liquid background unavailable, keeping gradient:", e));
}

// 🔥 Local visit count + analytics (once per page load, not per menu visit)
const visits = Number(localStorage.getItem("visits") || 0) + 1;
localStorage.setItem("visits", visits);
console.log(`🌍 Nombre total de visiteurs : ${visits}`);
if (typeof gtag === "function") {
  gtag("event", "page_view", { page_path: "/menu" });
}

// 🌍 Global visitor counter — falls back to the local count if the API is down
const visitorCount = document.getElementById("visitor-count");
fetch("https://abacus.jasoncameron.dev/hit/ahmedbenabdallah29435.github.io/visits")
  .then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  })
  .then((data) => {
    if (!Number.isFinite(data.value)) throw new Error("Unexpected counter response");
    visitorCount.textContent = data.value.toLocaleString("en");
  })
  .catch(() => {
    visitorCount.textContent = visits;
  });

document.getElementById("copyright-year").textContent = new Date().getFullYear();

// 🔓 Portfolio unlock (persists across visits once the door has been opened)
function unlockPortfolioButton() {
  portfolioBtn.classList.remove("menu-btn--locked");
  portfolioBtn.classList.add("menu-btn--unlocked");
  portfolioBtn.textContent = "🌍 Portfolio (Unlocked!)";
  menuSub.textContent = "You found the treasure! Open it below, or keep exploring.";
}

if (localStorage.getItem("portfolioUnlocked") === "true") {
  unlockPortfolioButton();
}

// 🎁 "New portfolio coming soon" window, used by the menu and the final reward
const reward = document.getElementById("reward");
let onRewardClosed = null;

function showReward(onClosed = null) {
  onRewardClosed = onClosed;
  reward.showModal();
}

document.getElementById("reward-close").addEventListener("click", () => reward.close());
reward.addEventListener("close", () => {
  clearHeldKeys();
  onRewardClosed?.();
  onRewardClosed = null;
});

portfolioBtn.addEventListener("click", () => {
  if (portfolioBtn.classList.contains("menu-btn--unlocked")) {
    showReward();
  } else {
    portfolioBtn.classList.remove("shake");
    void portfolioBtn.offsetWidth; // restart the CSS animation
    portfolioBtn.classList.add("shake");
  }
});

const backToMenuBtn = document.getElementById("back-to-menu");
let gameStarted = false;

startBtn.addEventListener("click", () => {
  menuEl.classList.add("menu--hidden");
  musicToggleBtn.classList.add("is-visible");
  quest.classList.add("is-visible");
  clearHeldKeys();
  backToMenuBtn.classList.add("is-visible");
  if (liquidEther) liquidEther.pause(); // don't burn GPU behind the game

  if (!gameStarted) {
    gameStarted = true;
    startMusic();
    k.go("main");
  } else {
    k.debug.paused = false; // resume the frozen game — audio comes back with it
  }
});

backToMenuBtn.addEventListener("click", () => {
  closeDialogue();
  clearHeldKeys();
  quest.classList.remove("is-visible");
  k.debug.paused = true; // freezes the game loop and suspends all audio
  startBtn.textContent = "▶ Resume Adventure";
  menuEl.classList.remove("menu--hidden");
  backToMenuBtn.classList.remove("is-visible");
  musicToggleBtn.classList.remove("is-visible");
  if (liquidEther) liquidEther.start();
});

k.scene("menu", () => {
  // Boot scene — the DOM menu overlay is already visible; Start launches "main"
});

function setQuest(text, isDone = false) {
  quest.textContent = text;
  quest.classList.toggle("is-done", isDone);
  quest.classList.remove("bump");
  void quest.offsetWidth; // restart the CSS animation
  quest.classList.add("bump");
}

const MAP_ART_WIDTH = 416; // the last column of the map image is empty

k.scene("main", async () => {
  let hasCelebrated = false; // confetti fires once per playthrough

  setQuest(`⭐ 0 / ${objectsToUnlock} objects`);

  const mapData = await (await fetch("./map.json")).json();
  const layers = mapData.layers;

  const map = k.add([k.sprite("map"), k.pos(0), k.scale(scaleFactor)]);

  const player = k.make([
    k.sprite("hero", { anim: `${getOutfit()}-idle-down` }),
    k.area({ shape: new k.Rect(k.vec2(0, 5), 10, 10) }),
    k.body(),
    k.anchor("center"),
    k.pos(),
    k.scale(scaleFactor),
    {
      speed: 250,
      direction: "down",
      isInDialogue: false,
      interactions: 0, // Track interactions
      interactedObjects: new Set(), // Store unique objects interacted with
    },
    "player",
  ]);

  let newAreaBoundary = null; // Store the boundary so we can remove it later

  const boundaryByName = new Map(
    layers.flatMap((layer) => layer.objects ?? []).map((object) => [object.name, object])
  );

  // ❗ Bouncing marker above an object the player hasn't visited yet
  const markers = new Map();
  function addMarker({ name, x, y, width }) {
    const baseY = y * scaleFactor - 16;
    const marker = k.add([
      k.pos((x + width / 2) * scaleFactor, baseY),
      k.z(50),
      {
        draw() {
          const part = (w, h, px, py, color) =>
            k.drawRect({ width: w, height: h, pos: k.vec2(px, py), anchor: "center", color });
          const dark = k.rgb(47, 17, 72);
          const gold = k.rgb(255, 209, 102);
          part(16, 24, 0, -14, dark);
          part(16, 14, 0, 2, dark);
          part(8, 16, 0, -14, gold);
          part(8, 6, 0, 2, gold);
        },
      },
    ]);
    const phase = k.rand(0, Math.PI * 2);
    marker.onUpdate(() => {
      marker.pos.y = baseY + Math.round(Math.sin(k.time() * 4 + phase) * 4);
    });
    markers.set(name, marker);
  }

  function removeMarker(name) {
    markers.get(name)?.destroy();
    markers.delete(name);
  }

  function interact(name) {
    if (player.isInDialogue) return;
    player.isInDialogue = true;
    playAnim("idle");
    if (name === "pc2") {
      celebrate();
      showReward(() => (player.isInDialogue = false));
      return;
    }

    displayDialogue(dialogueTitles[name], dialogueData[name], () => {
      player.isInDialogue = false;
      if (name === "newarea" || player.interactedObjects.has(name)) return;

      player.interactedObjects.add(name);
      player.interactions = player.interactedObjects.size;
      removeMarker(name);
      k.play("interaction-sound");

      if (!newAreaBoundary) return;
      if (player.interactions >= objectsToUnlock) openDoor();
      else setQuest(`⭐ ${player.interactions} / ${objectsToUnlock} objects`);
    });
  }

  // 👔 Wardrobe against the back wall, between the two right-hand windows (map pixels)
  const wardrobeSpot = { name: "wardrobe", x: 352, y: 58, width: 20, height: 30 };
  map.add([
    k.sprite("wardrobe"),
    k.pos(wardrobeSpot.x, wardrobeSpot.y),
    k.area(),
    k.body({ isStatic: true }),
    "wardrobe",
  ]);
  addMarker(wardrobeSpot);

  player.onCollide("wardrobe", () => {
    if (player.isInDialogue) return;
    player.isInDialogue = true;
    removeMarker("wardrobe");
    player.direction = "down"; // face the camera to show the outfit
    playAnim("idle");
    openWardrobe({
      onChange: () => k.play("interaction-sound"),
      onClosed: () => {
        clearHeldKeys();
        player.isInDialogue = false;
      },
    });
  });

  function openDoor() {
    newAreaBoundary.destroy();
    newAreaBoundary = null;
    localStorage.setItem("portfolioUnlocked", "true");
    unlockPortfolioButton();
    flashScreen();
    showUnlockBanner("DOOR UNLOCKED!");
    setQuest("🔑 Go through the door!");
    addMarker(boundaryByName.get("newarea")); // point at the open door…
    addMarker(boundaryByName.get("pc2")); // …and at the final reward
  }

  function celebrate() {
    if (hasCelebrated) return;
    hasCelebrated = true;
    removeMarker("newarea");
    removeMarker("pc2");
    setQuest("🏆 Completed!", true);
    spawnConfetti();

    localStorage.setItem("completions", Number(localStorage.getItem("completions") || 0) + 1);
    if (typeof gtag === "function") {
      gtag("event", "game_complete", {
        event_category: "Game",
        event_label: "Player reached the final reward",
      });
    }
  }

  for (const layer of layers) {
    if (layer.name === "boundaries") {
      for (const boundary of layer.objects) {
        const boundaryObject = map.add([
          k.area({ shape: new k.Rect(k.vec2(0), boundary.width, boundary.height) }),
          k.body({ isStatic: true }),
          k.pos(boundary.x, boundary.y),
          boundary.name,
        ]);
  
        if (boundary.name === "newarea") {
          newAreaBoundary = boundaryObject; // Store it for later removal
        }
  
        if (boundary.name) {
          if (!["exit", "newarea", "pc2"].includes(boundary.name)) addMarker(boundary);
          player.onCollide(boundary.name, () => interact(boundary.name));
        }
      }
    }

    if (layer.name === "spawnpoints") {
      for (const entity of layer.objects) {
        if (entity.name === "player") {
          player.pos = k.vec2(
            (map.pos.x + entity.x) * scaleFactor,
            (map.pos.y + entity.y) * scaleFactor
          );
          k.add(player);
          continue;
        }
      }
    }
  }

  setCamScale(k);
  k.onResize(() => setCamScale(k));

  // state is "walk" or "idle"; keeps the current animation if already playing
  function playAnim(state) {
    const axis = ["left", "right"].includes(player.direction) ? "side" : player.direction;
    const anim = `${getOutfit()}-${state}-${axis}`;
    if (player.curAnim() !== anim) player.play(anim);
  }

  function getMoveDirection() {
    const keys = getKeyboardDirection();
    if (keys.x || keys.y) return k.vec2(keys.x, keys.y).unit();

    if (isPointerHeld()) {
      const toPointer = k.toWorld(k.mousePos()).sub(player.pos);
      if (toPointer.len() > 8) return toPointer.unit(); // close enough: stand still
    }
    return null;
  }

  // Follow the player without showing the empty space around the map
  function getCamTarget() {
    const view = k.vec2(k.width() / k.camScale().x, k.height() / k.camScale().y);
    const size = k.vec2(MAP_ART_WIDTH, mapData.height * mapData.tileheight)
      .scale(scaleFactor);
    const follow = (value, viewLength, mapLength) =>
      viewLength >= mapLength
        ? mapLength / 2
        : k.clamp(value, viewLength / 2, mapLength - viewLength / 2);

    const x = follow(player.pos.x, view.x, size.x);
    // Move the player into the upper part of the screen, above the dialogue box
    if (player.isInDialogue) return k.vec2(x, player.pos.y + view.y * 0.2);
    return k.vec2(x, follow(player.pos.y - 50, view.y, size.y));
  }

  let cam = getCamTarget();

  k.onUpdate(() => {
    const dir = player.isInDialogue ? null : getMoveDirection();
    if (dir) {
      if (Math.abs(dir.x) >= Math.abs(dir.y)) {
        player.direction = dir.x > 0 ? "right" : "left";
        player.flipX = dir.x < 0;
      } else {
        player.direction = dir.y > 0 ? "down" : "up";
      }
      player.move(dir.scale(player.speed));
    }
    playAnim(dir ? "walk" : "idle");

    cam = cam.lerp(getCamTarget(), Math.min(1, k.dt() * 8));
    k.camPos(cam);
  });

  function flashScreen() {
    k.play("door-sound"); // 🔊 Play door sound effect when unlocking new area
  
    const flash = k.add([
      k.rect(k.width(), k.height()),
      k.color(255, 255, 255),
      k.pos(0, 0),
      k.opacity(1),
      k.fixed(),
    ]);
  
    k.wait(0.1, () => {
      k.tween(1, 0, 1, (val) => (flash.opacity = val), k.easings.easeOutQuad).then(() =>
        flash.destroy()
      );
    });

    k.shake(5);
  }

  // 🔓 Big animated banner shown when the new area unlocks (styled in index.html)
  function showUnlockBanner(msg) {
    const banner = document.getElementById("unlock-banner");
    banner.textContent = msg;
    banner.classList.remove("is-visible");
    void banner.offsetWidth; // restart the CSS animation
    banner.classList.add("is-visible");
  }

  // 🎉 Confetti burst for reaching the final reward
  function spawnConfetti() {
    const palette = [
      [255, 209, 102],
      [78, 205, 196],
      [255, 107, 107],
      [199, 125, 255],
      [255, 159, 252],
    ];

    for (let i = 0; i < 120; i++) {
      const c = palette[Math.floor(Math.random() * palette.length)];
      const piece = k.add([
        k.rect(k.rand(4, 9), k.rand(4, 9)),
        k.color(c[0], c[1], c[2]),
        k.pos(k.rand(0, k.width()), k.rand(-80, -10)),
        k.anchor("center"),
        k.fixed(),
        k.z(99),
        k.opacity(1),
        k.rotate(k.rand(0, 360)),
        k.lifespan(k.rand(2, 3.5), { fade: 0.5 }),
        {
          vx: k.rand(-70, 70),
          vy: k.rand(100, 260),
          vr: k.rand(-240, 240),
        },
      ]);

      piece.onUpdate(() => {
        piece.pos.x += piece.vx * k.dt();
        piece.pos.y += piece.vy * k.dt();
        piece.angle += piece.vr * k.dt();
        piece.vy += 220 * k.dt(); // gravity
      });
    }
  }
});

k.loadSound("background-music", "./sounds/background-music.mp3");
k.loadSound("interaction-sound", "./sounds/interaction.mp3"); // Sound effect when interacting
k.loadSound("door-sound", "./sounds/door.mp3"); // Played when the door unlocks

k.go("menu");
