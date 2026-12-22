import { clamp } from "../core/motion.js";
import { inkstonePalette } from "../core/palette.js";
import { createSwayState, outlineWidth, updateSwayMotion } from "./helpers.js";
import { createScarfAccessory } from "./scarf.js";

function starPath(ctx, x, y, outer, inner, points = 5) {
  ctx.beginPath();
  for (let index = 0; index < points * 2; index += 1) {
    const angle = -Math.PI / 2 + (index * Math.PI) / points;
    const radius = index % 2 === 0 ? outer : inner;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawSpringCollar(context) {
  const { ctx, pose, S, ink, lineWidth } = context;
  const palette = inkstonePalette();
  const outline = outlineWidth(lineWidth, 0.7, 0.36);

  ctx.save();
  ctx.translate(0, -7.3 * S);
  ctx.rotate(pose.lean * 0.8);
  ctx.lineCap = ctx.lineJoin = "round";

  for (const y of [-1.1 * S, 0.1 * S]) {
    ctx.beginPath();
    ctx.moveTo(-2.45 * S, y);
    ctx.quadraticCurveTo(-1.1 * S, y - 0.42 * S, 0, y);
    ctx.quadraticCurveTo(1.1 * S, y + 0.42 * S, 2.45 * S, y);
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.05, 2.25 * S);
    ctx.stroke();
    ctx.strokeStyle = palette.red;
    ctx.lineWidth = Math.max(0.72, 1.25 * S);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, -0.5 * S, 0.52 * S, 0, Math.PI * 2);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-0.22 * S, -0.5 * S);
  ctx.lineTo(0.22 * S, -0.5 * S);
  ctx.strokeStyle = palette.redDark;
  ctx.lineWidth = Math.max(0.55, lineWidth * 0.3);
  ctx.stroke();
  ctx.restore();
}

export const springCollarAccessory = Object.freeze({
  id: "spring-collar",
  label: "新春盘扣",
  slot: "chest",
  anchor: "chest",
  priority: 10,
  layers: Object.freeze([
    Object.freeze({ stage: "chest", draw: drawSpringCollar }),
  ]),
});

export function drawValentinesBow(context) {
  const { ctx, neckX, neckY, pose, S, ink, lineWidth } = context;
  const palette = inkstonePalette();
  const outline = outlineWidth(lineWidth, 0.8, 0.46);

  ctx.save();
  ctx.translate(neckX, neckY + 0.45 * S);
  ctx.rotate(pose.lean);
  ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;

  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(side * 2.2 * S, -1.55 * S, side * 3.25 * S, -0.45 * S);
    ctx.quadraticCurveTo(side * 2.75 * S, 0.2 * S, side * 3.1 * S, 0.72 * S);
    ctx.quadraticCurveTo(side * 1.75 * S, 0.86 * S, 0, 0);
    ctx.closePath();
    ctx.fillStyle = palette.pink;
    ctx.fill();
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 0.64 * S, 0, Math.PI * 2);
  ctx.fillStyle = palette.pinkDark;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export const valentinesBowAccessory = Object.freeze({
  id: "valentines-bow",
  label: "情书蝴蝶结",
  slot: "neckwear",
  anchor: "neck",
  priority: 10,
  layers: Object.freeze([
    Object.freeze({ stage: "neckwear", draw: drawValentinesBow }),
  ]),
});

function createBackpackAccessory({
  id,
  label,
  fill,
  dark,
  accent,
  emblem,
}) {
  const drawBody = (context) => {
    const { ctx, pose, S, ink, lineWidth, motion } = context;
    const palette = inkstonePalette();
    const tilt = (motion?.backpack?.angle || 0) * 0.35;
    const outline = outlineWidth(lineWidth, 0.85, 0.5);

    ctx.save();
    ctx.translate(-2.2 * S, -6.5 * S);
    ctx.rotate(pose.lean * 0.7 + tilt);
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
    ctx.lineWidth = outline;

    ctx.beginPath();
    ctx.roundRect(-3.05 * S, -3.6 * S, 5.8 * S, 7.1 * S, 1.35 * S);
    ctx.fillStyle = palette[fill];
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-2.9 * S, -1.3 * S);
    ctx.quadraticCurveTo(-0.3 * S, 0.1 * S, 2.55 * S, -1.35 * S);
    ctx.lineTo(2.45 * S, -2.95 * S);
    ctx.quadraticCurveTo(-0.2 * S, -3.75 * S, -2.95 * S, -2.85 * S);
    ctx.closePath();
    ctx.fillStyle = palette[dark];
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(-1.55 * S, 0.25 * S, 3.05 * S, 2.2 * S, 0.55 * S);
    ctx.fillStyle = palette[accent];
    ctx.fill();
    ctx.stroke();

    if (emblem === "star") {
      starPath(ctx, -0.05 * S, -1.58 * S, 0.58 * S, 0.24 * S);
      ctx.fillStyle = palette.gold;
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-0.85 * S, -1.55 * S);
      ctx.lineTo(0.75 * S, -1.55 * S);
      ctx.moveTo(-0.05 * S, -2.05 * S);
      ctx.lineTo(-0.05 * S, -1.05 * S);
      ctx.strokeStyle = palette.gold;
      ctx.lineWidth = Math.max(0.75, lineWidth * 0.42);
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawStraps = (context) => {
    const { ctx, S, ink, lineWidth, pose } = context;
    ctx.save();
    ctx.rotate(pose.lean * 0.45);
    ctx.lineCap = "round";
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.1, 2.4 * S);
    for (const x of [-1.65, 1.55]) {
      ctx.beginPath();
      ctx.moveTo(x * S, -10.2 * S);
      ctx.quadraticCurveTo((x + 0.45) * S, -7.2 * S, (x + 0.55) * S, -4.8 * S);
      ctx.stroke();
    }
    ctx.strokeStyle = paletteForStrap(context);
    ctx.lineWidth = Math.max(0.65, lineWidth * 0.45);
    for (const x of [-1.65, 1.55]) {
      ctx.beginPath();
      ctx.moveTo(x * S, -10.2 * S);
      ctx.quadraticCurveTo((x + 0.45) * S, -7.2 * S, (x + 0.55) * S, -4.8 * S);
      ctx.stroke();
    }
    ctx.restore();
  };

  const paletteForStrap = (context) => {
    const palette = inkstonePalette();
    return palette[dark];
  };

  return Object.freeze({
    id,
    label,
    slot: "back",
    anchor: "back",
    priority: 10,
    createState: () => ({ backpack: createSwayState() }),
    updateMotion(context) {
      updateSwayMotion(context.motion.backpack, context, { maxAngle: 0.12, stiffness: 20 });
    },
    layers: Object.freeze([
      Object.freeze({ stage: "behind", order: 5, draw: drawBody }),
      Object.freeze({ stage: "chest", order: -5, draw: drawStraps }),
    ]),
  });
}

export const laborBackpackAccessory = createBackpackAccessory({
  id: "labor-backpack",
  label: "劳动小背包",
  fill: "brown",
  dark: "brownDark",
  accent: "cream",
  emblem: "strap",
});

export const nationalBackpackAccessory = createBackpackAccessory({
  id: "national-backpack",
  label: "国庆红背包",
  fill: "red",
  dark: "redDark",
  accent: "cream",
  emblem: "star",
});

export const nationalStarAccessory = Object.freeze({
  id: "national-star",
  label: "金星徽章",
  slot: "badge",
  anchor: "chest",
  priority: 10,
  layers: Object.freeze([
    Object.freeze({
      stage: "chest",
      order: 10,
      draw(context) {
        const { ctx, S, ink, lineWidth, pose } = context;
        const palette = inkstonePalette();
        ctx.save();
        ctx.translate(1.65 * S, -7.55 * S);
        ctx.rotate(pose.lean * 0.7);
        starPath(ctx, 0, 0, 1.05 * S, 0.43 * S);
        ctx.fillStyle = palette.gold;
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = outlineWidth(lineWidth, 0.65, 0.36);
        ctx.stroke();
        ctx.restore();
      },
    }),
  ]),
});

export function drawDragonBoatCord(context) {
  const { ctx, neckX, neckY, pose, S, ink, lineWidth } = context;
  const palette = inkstonePalette();

  ctx.save();
  ctx.translate(neckX, neckY + 0.35 * S);
  ctx.rotate(pose.lean);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.45, 3.05 * S);
  ctx.beginPath();
  ctx.moveTo(-3.8 * S, 0);
  ctx.quadraticCurveTo(0, 1.05 * S, 3.8 * S, 0);
  ctx.stroke();
  ctx.strokeStyle = palette.cream;
  ctx.lineWidth = Math.max(0.95, 2.05 * S);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(1.35 * S, 0.6 * S);
  ctx.quadraticCurveTo(1.8 * S, 2.1 * S, 1.5 * S, 3.55 * S);
  ctx.moveTo(1.45 * S, 0.55 * S);
  ctx.quadraticCurveTo(2.65 * S, 1.8 * S, 2.75 * S, 3.1 * S);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.35, 2.75 * S);
  ctx.stroke();
  ctx.strokeStyle = palette.cream;
  ctx.lineWidth = Math.max(0.85, 1.75 * S);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(1.4 * S, 0.62 * S, 0.58 * S, 0, Math.PI * 2);
  ctx.fillStyle = palette.cream;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outlineWidth(lineWidth, 0.7, 0.4);
  ctx.stroke();
  ctx.restore();
}

export const dragonBoatCordAccessory = Object.freeze({
  id: "dragon-boat-cord",
  label: "米白粽绳",
  slot: "neckwear",
  anchor: "neck",
  priority: 10,
  layers: Object.freeze([
    Object.freeze({ stage: "neckwear", draw: drawDragonBoatCord }),
  ]),
});

export function drawMidAutumnMoonBrooch(context) {
  const { ctx, S, ink, lineWidth, pose, paper } = context;
  const palette = inkstonePalette();

  ctx.save();
  ctx.translate(1.45 * S, -7.45 * S);
  ctx.rotate(pose.lean * 0.65);
  ctx.beginPath();
  ctx.arc(0, 0, 1.22 * S, 0, Math.PI * 2);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outlineWidth(lineWidth, 0.7, 0.38);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0.48 * S, -0.18 * S, 1.02 * S, 0, Math.PI * 2);
  ctx.fillStyle = paper;
  ctx.fill();

  starPath(ctx, -0.42 * S, -0.18 * S, 0.27 * S, 0.1 * S, 4);
  ctx.fillStyle = palette.trim;
  ctx.fill();
  ctx.restore();
}

export const midAutumnMoonBroochAccessory = Object.freeze({
  id: "moon-brooch",
  label: "月亮胸针",
  slot: "chest",
  anchor: "chest",
  priority: 10,
  layers: Object.freeze([
    Object.freeze({ stage: "chest", draw: drawMidAutumnMoonBrooch }),
  ]),
});

export const winterScarfAccessory = createScarfAccessory({
  id: "winter-scarf",
  label: "米白围巾",
  colors: { main: "cream", dark: "blueDark" },
});

export const halloweenBatAccessory = Object.freeze({
  id: "halloween-bat",
  label: "小蝙蝠",
  slot: "charm",
  anchor: "wizard-hat-tip",
  priority: 10,
  requires: Object.freeze(["wizard-hat"]),
  createState: () => ({ bat: { lag: 0, phase: 0 } }),
  updateMotion({ motion, dt, S, reduce, state }) {
    const bat = motion?.bat;
    if (!bat) return;
    if (reduce) {
      bat.lag = 0;
      return;
    }
    const step = clamp(Number(dt) || 0, 0, 0.05);
    const target = clamp(-state.vx * state.dir / (850 * S) - state.vy / (1800 * S), -0.25, 0.25);
    bat.lag += (target - bat.lag) * (1 - Math.exp(-11 * step));
    bat.phase += step * 6;
  },
  layers: Object.freeze([
    Object.freeze({
      stage: "charm",
      draw(context) {
        const { ctx, hx, hy, headR, ink, lineWidth, motion, reduce } = context;
        const palette = inkstonePalette();
        const bat = motion?.bat || { lag: 0, phase: 0 };
        const flap = reduce ? 0.35 : 0.35 + Math.sin(bat.phase) * 0.28;
        const outline = outlineWidth(lineWidth, 0.55, 0.3);

        ctx.save();
        ctx.translate(hx + 0.96 * headR, hy - 2.58 * headR);
        ctx.rotate(bat.lag);
        ctx.fillStyle = palette.purpleDark;
        ctx.strokeStyle = ink;
        ctx.lineWidth = outline;
        ctx.beginPath();
        ctx.moveTo(0, 0.18 * headR);
        ctx.quadraticCurveTo(-0.55 * headR, -0.3 * headR, -1.05 * headR, (flap - 0.35) * headR);
        ctx.quadraticCurveTo(-0.72 * headR, 0.04 * headR, -0.5 * headR, 0.48 * headR);
        ctx.quadraticCurveTo(-0.22 * headR, 0.18 * headR, 0, 0.55 * headR);
        ctx.quadraticCurveTo(0.22 * headR, 0.18 * headR, 0.5 * headR, 0.48 * headR);
        ctx.quadraticCurveTo(0.72 * headR, 0.04 * headR, 1.05 * headR, (flap - 0.35) * headR);
        ctx.quadraticCurveTo(0.55 * headR, -0.3 * headR, 0, 0.18 * headR);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      },
    }),
  ]),
});
