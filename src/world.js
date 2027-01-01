// Living things and decoration: Mimi the cat, the fireplace, the TV glow, the projects sign
import { scaleFactor } from "./constants.js";
import { k } from "./kaboomCtx.js";
import { onLanguage, t } from "./i18n.js";

k.loadSprite("cat", "./cat.png", {
  sliceX: 5,
  anims: { sit: 0, walk: { from: 1, to: 4, loop: true, speed: 10 } },
});
k.loadSprite("fireplace", "./fireplace.png", {
  sliceX: 4,
  anims: { burn: { from: 0, to: 3, loop: true, speed: 7 } },
});
k.loadFont("monogram", "./monogram.ttf");

const FOLLOW_DISTANCE = 76;

// Mimi strolls near her corner, then follows in the player's footsteps once they have met
export function addCat(player) {
  const home = k.vec2(1440, 690);
  const cat = k.add([
    k.sprite("cat", { anim: "sit" }),
    k.pos(home),
    k.anchor("bot"),
    k.scale(scaleFactor),
    k.area(),
    k.z(9),
    { isFollowing: false },
    "mimi",
  ]);

  const trail = [];
  let target = home;
  let wait = 2;

  function walkTo(point, speed) {
    const step = point.sub(cat.pos);
    if (Math.abs(step.x) > 1) cat.flipX = step.x < 0;
    cat.moveTo(point, speed);
    if (cat.curAnim() !== "walk") cat.play("walk");
  }
  function sit() {
    if (cat.curAnim() !== "sit") cat.play("sit");
  }

  cat.onUpdate(() => {
    if (!cat.isFollowing) {
      if (player.isInDialogue) return sit();
      if (cat.pos.dist(target) > 2) return walkTo(target, 60);
      sit();
      wait -= k.dt();
      if (wait > 0) return;
      wait = k.rand(1.5, 4);
      target = home.add(k.rand(-70, 50), k.rand(-90, 40));
      return;
    }

    const feet = player.pos.add(0, 46);
    const last = trail.at(-1) ?? cat.pos;
    if (feet.dist(last) > 8) trail.push(feet);
    if (!trail.length || feet.dist(cat.pos) < FOLLOW_DISTANCE) {
      if (feet.dist(cat.pos) < FOLLOW_DISTANCE) trail.length = 0;
      return sit();
    }
    if (cat.pos.dist(trail[0]) < 6 && trail.length > 1) trail.shift();
    walkTo(trail[0], trail.length > 30 ? 480 : 255);
  });

  return cat;
}

export function addDecor(map) {
  map.add([k.sprite("fireplace", { anim: "burn" }), k.pos(90, 55)]);

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const flicker = (speed, phase) =>
    calm ? 0.5 : 0.5 + 0.3 * Math.sin(k.time() * speed + phase) + 0.2 * Math.sin(k.time() * speed * 2.7);

  // Warm light in front of the fire, and the glow of the TV on the rug
  k.add([
    k.z(1),
    {
      draw() {
        const fire = k.vec2(104, 84).scale(scaleFactor);
        for (const [rx, ry] of [[150, 46], [105, 32], [60, 18]]) {
          k.drawEllipse({ pos: fire, radiusX: rx, radiusY: ry, color: k.rgb(255, 150, 50), opacity: 0.07 + 0.06 * flicker(7, 0) });
        }
        const colors = [[120, 190, 255], [190, 150, 255], [130, 240, 210]];
        const scene = calm ? 0 : Math.floor(k.time() / 1.7) % colors.length;
        k.drawPolygon({
          pts: [[113, 137], [127, 137], [140, 117], [100, 117]].map(([x, y]) => k.vec2(x, y).scale(scaleFactor)),
          color: k.rgb(...colors[scene]),
          opacity: 0.16 + 0.14 * flicker(5, scene),
        });
      },
    },
  ]);

  // Sign above the opening to the projects room
  const sign = k.add([k.pos(1600, 412), k.anchor("center"), k.z(2), { label: "" }]);
  sign.onDraw(() => {
    k.drawRect({ width: 136, height: 40, anchor: "center", color: k.rgb(47, 17, 72) });
    k.drawRect({ width: 128, height: 32, anchor: "center", color: k.rgb(255, 209, 102) });
    k.drawText({ text: sign.label, font: "monogram", size: 32, pos: k.vec2(0, -2), anchor: "center", color: k.rgb(47, 17, 72) });
  });
  onLanguage(() => (sign.label = t("projectsSign")));
}
