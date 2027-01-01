import { objectsToUnlock, outfits, projects, scaleFactor, skills } from "./constants.js";
import { k } from "./kaboomCtx.js";
import { playSound, startMusic } from "./audio.js";
import { openDialog, openProject, showToast } from "./dialogs.js";
import { onLanguage, t } from "./i18n.js";
import { clearHeldKeys, getKeyboardDirection, isPointerHeld } from "./input.js";
import { closeDialogue, displayDialogue, setCamScale } from "./utils.js";
import { getOutfit, openWardrobe, unlockOutfit } from "./wardrobe.js";
import { addCat, addDecor } from "./world.js";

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
k.loadSprite("mailbox", "./mailbox.png");
k.loadSprite("projects", "./projects.png", { sliceX: projects.length });
k.loadSprite("skills", "./skills.png", { sliceX: skills.length });
k.loadSprite("chest", "./chest.png", {
  sliceX: 3,
  anims: { closed: 0, open: { from: 0, to: 2, speed: 5 } },
});
k.loadSprite("map", "./map.png");

k.setBackground(k.Color.fromHex("#a86434"));

// ============ DOM MENU ============
const menuEl = document.getElementById("menu");
const startBtn = document.getElementById("start-btn");
const portfolioBtn = document.getElementById("portfolio-btn");
const musicToggleBtn = document.getElementById("music-toggle");
const backToMenuBtn = document.getElementById("back-to-menu");
const skillsHud = document.getElementById("skills");

const menuSub = document.getElementById("menu-sub");
const quest = document.getElementById("quest");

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
let isUnlocked = localStorage.getItem("portfolioUnlocked") === "true";
let gameStarted = false;

function updateMenu() {
  portfolioBtn.classList.toggle("menu-btn--locked", !isUnlocked);
  portfolioBtn.classList.toggle("menu-btn--unlocked", isUnlocked);
  portfolioBtn.textContent = t(isUnlocked ? "portfolioUnlocked" : "portfolioLocked");
  menuSub.innerHTML = t(isUnlocked ? "menuSubUnlocked" : "menuSub");
  startBtn.textContent = t(gameStarted ? "resumeGame" : "start");
  backToMenuBtn.title = t("backToMenu");
  backToMenuBtn.setAttribute("aria-label", backToMenuBtn.title);
}
onLanguage(updateMenu);

portfolioBtn.addEventListener("click", () => {
  if (isUnlocked) {
    openDialog("reward");
  } else {
    portfolioBtn.classList.remove("shake");
    void portfolioBtn.offsetWidth; // restart the CSS animation
    portfolioBtn.classList.add("shake");
  }
});

startBtn.addEventListener("click", () => {
  menuEl.classList.add("menu--hidden");
  musicToggleBtn.classList.add("is-visible");
  quest.classList.add("is-visible");
  skillsHud.classList.add("is-visible");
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
  skillsHud.classList.remove("is-visible");
  k.debug.paused = true; // freezes the game loop and suspends all audio
  updateMenu();
  menuEl.classList.remove("menu--hidden");
  backToMenuBtn.classList.remove("is-visible");
  musicToggleBtn.classList.remove("is-visible");
  if (liquidEther) liquidEther.start();
});

k.scene("menu", () => {
  // Boot scene — the DOM menu overlay is already visible; Start launches "main"
});

// Current goal, e.g. setQuest("questObjects", { n: 2, total: 5 })
let currentQuest = null;

function setQuest(key, values) {
  currentQuest = { key, values };
  quest.textContent = t(key, values);
  quest.classList.toggle("is-done", key === "questDone");
  quest.classList.remove("bump");
  void quest.offsetWidth; // restart the CSS animation
  quest.classList.add("bump");
}
onLanguage(() => {
  if (currentQuest) quest.textContent = t(currentQuest.key, currentQuest.values);
});

// One icon per skill, grey until collected
const skillIcons = skills.map(({ name }, index) => {
  const icon = document.createElement("span");
  icon.className = "skill-icon";
  icon.style.setProperty("--frame", index);
  icon.title = name;
  skillsHud.append(icon);
  return icon;
});

k.scene("main", async () => {
  let hasCelebrated = false; // confetti fires once per playthrough

  setQuest("questObjects", { n: 0, total: objectsToUnlock });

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
    k.z(10),
    {
      speed: 250,
      direction: "down",
      isInDialogue: false,
      hasTextbox: false, // the camera makes room for the text box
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
    const isOnWall = name.startsWith("project-") || name === "mailbox";
    const baseY = (isOnWall ? y - 27 : y) * scaleFactor - 8;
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

  const seenProjects = new Set();
  let isChestOpen = false;

  function interact(name) {
    if (player.isInDialogue) return;
    player.isInDialogue = true;
    if (name === "wardrobe") player.direction = "down"; // face the camera to show the outfit
    playAnim("idle");

    const end = () => (player.isInDialogue = false);

    if (name === "chest") return openChest(end);

    if (name === "wardrobe") {
      removeMarker(name);
      openWardrobe({ onChange: () => playSound("interaction"), onClosed: end });
      return;
    }

    if (name === "mailbox") {
      openDialog("contact", () => {
        end();
        visit(name);
      });
      return;
    }

    if (name.startsWith("project-")) {
      const index = Number(name.split("-")[1]);
      openProject(index, () => {
        end();
        visit(name);
        seenProjects.add(index);
        checkLegend();
      });
      return;
    }

    if (name === "mimi") playSound("meow");
    player.hasTextbox = true;
    displayDialogue(t(`titles.${name}`), t(`dialogues.${name}`), () => {
      player.hasTextbox = false;
      end();
      if (name === "mimi") cat.isFollowing = true;
      if (name !== "newarea") visit(name);
    });
  }

  // Counts an object the first time it is visited
  function visit(name) {
    if (player.interactedObjects.has(name)) return;
    player.interactedObjects.add(name);
    removeMarker(name);
    playSound("interaction");

    if (!newAreaBoundary) return;
    const n = player.interactedObjects.size;
    if (n >= objectsToUnlock) openDoor();
    else setQuest("questObjects", { n, total: objectsToUnlock });
  }

  function earnOutfit(id) {
    if (!unlockOutfit(id)) return;
    playSound("pickup");
    showToast(t("outfitFound", { name: t(`outfits.${id}`) }));
    addMarker(wardrobeSpot);
  }

  function checkLegend() {
    if (isChestOpen && seenProjects.size === projects.length) earnOutfit("legend");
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
  player.onCollide("wardrobe", () => interact("wardrobe"));

  // 📬 Mailbox, 🖼️ projects on the wall, 🔥 fireplace and lights
  map.add([k.sprite("mailbox"), k.pos(18, 68)]);
  projects.forEach((_, i) => {
    const { x } = boundaryByName.get(`project-${i}`);
    map.add([k.sprite("projects", { frame: i }), k.pos(x, 54)]);
  });
  addDecor(map);

  // 😺 Mimi
  const cat = addCat(player);
  player.onCollide("mimi", () => {
    if (!cat.isFollowing) interact("mimi");
  });

  // ⭐ Skills to collect
  let skillsFound = 0;
  skillIcons.forEach((icon) => icon.classList.remove("is-found"));
  skills.forEach(({ name, x, y }, index) => {
    const baseY = y * scaleFactor;
    const item = k.add([
      k.sprite("skills", { frame: index }),
      k.pos(x * scaleFactor, baseY),
      k.anchor("center"),
      k.scale(3),
      k.area(),
      k.z(8),
      "skill",
    ]);
    item.onUpdate(() => (item.pos.y = baseY + Math.round(Math.sin(k.time() * 3 + index) * 4)));
    item.onCollide("player", () => {
      item.destroy();
      skillsFound++;
      skillIcons[index].classList.add("is-found");
      playSound("pickup");
      showToast(t("skillFound", { name, n: skillsFound, total: skills.length }));
      if (skillsFound === skills.length) k.wait(1.6, () => earnOutfit("pirate"));
    });
  });

  // 🎁 The treasure: the lid opens, coins fly out, then the "coming soon" window
  const chestSpot = boundaryByName.get("chest");
  const chest = map.add([k.sprite("chest", { anim: "closed" }), k.pos(chestSpot.x, chestSpot.y - 12)]);

  function openChest(onClosed) {
    if (isChestOpen) return openDialog("reward", onClosed);
    isChestOpen = true;
    chest.play("open");
    playSound("door");
    spawnCoins();
    celebrate();
    k.wait(1.1, () =>
      openDialog("reward", () => {
        onClosed();
        checkLegend();
      })
    );
  }

  function spawnCoins() {
    const origin = k.vec2(chestSpot.x + 11, chestSpot.y - 2).scale(scaleFactor);
    for (let i = 0; i < 26; i++) {
      const coin = k.add([
        k.rect(10, 10),
        k.color(255, 190, 40),
        k.pos(origin),
        k.anchor("center"),
        k.z(60),
        k.opacity(1),
        k.lifespan(k.rand(0.7, 1.2), { fade: 0.3 }),
        { velocity: k.vec2(k.rand(-190, 190), k.rand(-330, -120)) },
      ]);
      coin.onUpdate(() => {
        coin.velocity.y += 700 * k.dt();
        coin.pos = coin.pos.add(coin.velocity.scale(k.dt()));
      });
    }
  }

  function openDoor() {
    newAreaBoundary.destroy();
    newAreaBoundary = null;
    localStorage.setItem("portfolioUnlocked", "true");
    isUnlocked = true;
    updateMenu();
    flashScreen();
    showUnlockBanner(t("doorUnlocked"));
    setQuest("questDoor");
    addMarker(boundaryByName.get("newarea")); // point at the open door…
    addMarker(chestSpot); // …and at the treasure
  }

  function celebrate() {
    if (hasCelebrated) return;
    hasCelebrated = true;
    removeMarker("newarea");
    removeMarker("chest");
    setQuest("questDone");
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
          if (!["exit", "newarea", "chest"].includes(boundary.name)) addMarker(boundary);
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
    const size = k.vec2(mapData.width * mapData.tilewidth, mapData.height * mapData.tileheight)
      .scale(scaleFactor);
    const follow = (value, viewLength, mapLength) =>
      viewLength >= mapLength
        ? mapLength / 2
        : k.clamp(value, viewLength / 2, mapLength - viewLength / 2);

    const x = follow(player.pos.x, view.x, size.x);
    // Move the player into the upper part of the screen, above the dialogue box
    if (player.hasTextbox) return k.vec2(x, player.pos.y + view.y * 0.2);
    // Near the top, go a little past the map so the goal bar doesn't cover the treasure
    const overTop = k.clamp(1 - player.pos.y / 300, 0, 1) * (130 / k.camScale().y);
    return k.vec2(x, follow(player.pos.y - 50, view.y, size.y) - overTop);
  }

  let cam = getCamTarget();
  let stepTimer = 0; // seconds until the next footstep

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
      stepTimer -= k.dt();
      if (stepTimer <= 0) {
        stepTimer = 0.27;
        playSound("step", k.rand(-150, 150));
      }
    } else {
      stepTimer = 0;
    }
    playAnim(dir ? "walk" : "idle");

    cam = cam.lerp(getCamTarget(), Math.min(1, k.dt() * 8));
    k.camPos(cam);
  });

  function flashScreen() {
    playSound("door");
  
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

k.go("menu");
