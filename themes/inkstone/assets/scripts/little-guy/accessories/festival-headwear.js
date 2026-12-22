import { inkstonePalette } from "../core/palette.js";
import { createSwayState, updateSwayMotion } from "./helpers.js";

function drawStar(ctx, x, y, outer, inner, points, color, ink, lineWidth) {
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
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function headwearAccessory({ id, label, headroom, motionKey, draw }) {
  return Object.freeze({
    id,
    label,
    slot: "headwear",
    anchor: "head",
    priority: 10,
    headroom,
    createState: () => ({ [motionKey]: createSwayState() }),
    updateMotion(context) {
      updateSwayMotion(context.motion[motionKey], context, { maxAngle: 0.16 });
    },
    layers: Object.freeze([
      Object.freeze({ stage: "headwear", draw }),
    ]),
  });
}

function drawNewYearHat(context) {
  const { ctx, hx, hy, headR, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const tilt = motion?.newYearHat?.angle || 0;
  const bandY = hy - 0.66 * headR;
  const height = 1.43 * headR;
  const half = 0.68 * headR;
  const outline = Math.max(0.85, lineWidth * 0.5);

  ctx.save();
  ctx.translate(hx, bandY);
  ctx.rotate(tilt);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;

  ctx.beginPath();
  ctx.moveTo(-half, 0);
  ctx.lineTo(-half * 0.84, -height);
  ctx.lineTo(half * 0.84, -height);
  ctx.lineTo(half, 0);
  ctx.closePath();
  ctx.fillStyle = palette.slateDark;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-half * 0.9, -height * 0.32, half * 1.8, height * 0.17, 0.08 * headR);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 0, headR * 0.9, headR * 0.17, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.slateDark;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export const newYearHatAccessory = headwearAccessory({
  id: "new-year-hat",
  label: "元旦小礼帽",
  headroom: 4.5,
  motionKey: "newYearHat",
  draw: drawNewYearHat,
});

export function drawNewYearStar(context) {
  const { ctx, hx, hy, headR, ink, lineWidth, reduce, motion } = context;
  const palette = inkstonePalette();
  const phase = motion?.newYearHat?.phase || 0;
  const pulse = reduce ? 0 : 1 + Math.sin(phase * 2.2) * 0.12;
  const x = hx + 1.12 * headR;
  const y = hy - 1.68 * headR;
  ctx.save();
  drawStar(ctx, x, y, headR * 0.38 * pulse, headR * 0.16 * pulse, 4, palette.gold, ink, Math.max(0.65, lineWidth * 0.38));
  drawStar(
    ctx,
    x + headR * 0.36,
    y - headR * 0.38,
    headR * 0.15,
    headR * 0.06,
    4,
    palette.trim,
    ink,
    Math.max(0.55, lineWidth * 0.32),
  );
  ctx.restore();
}

export const newYearStarAccessory = Object.freeze({
  id: "new-year-star",
  label: "元旦星星",
  slot: "charm",
  anchor: "new-year-hat",
  priority: 10,
  requires: Object.freeze(["new-year-hat"]),
  layers: Object.freeze([
    Object.freeze({ stage: "charm", draw: drawNewYearStar }),
  ]),
});

function drawSpringCap(context) {
  const { ctx, hx, hy, headR, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const tilt = motion?.springCap?.angle || 0;
  const bandY = hy - 0.62 * headR;
  const outline = Math.max(0.85, lineWidth * 0.5);

  ctx.save();
  ctx.translate(hx, bandY);
  ctx.rotate(tilt);
  ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;

  ctx.beginPath();
  ctx.ellipse(0, 0, 0.91 * headR, 0.93 * headR, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = palette.red;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-0.98 * headR, -0.18 * headR, 1.96 * headR, 0.35 * headR, 0.12 * headR);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.stroke();

  // A small central seam and the gold finial make the round cap read as
  // Chinese rather than as another Santa hat.
  ctx.beginPath();
  ctx.moveTo(0, -0.92 * headR);
  ctx.quadraticCurveTo(-0.09 * headR, -0.48 * headR, 0, -0.17 * headR);
  ctx.lineWidth = Math.max(0.65, lineWidth * 0.4);
  ctx.strokeStyle = palette.redDark;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -0.98 * headR, 0.2 * headR, 0, Math.PI * 2);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;
  ctx.stroke();
  ctx.restore();
}

export const springCapAccessory = headwearAccessory({
  id: "spring-cap",
  label: "新春圆帽",
  headroom: 3.6,
  motionKey: "springCap",
  draw: drawSpringCap,
});

function drawLeafCap(context) {
  const { ctx, hx, hy, headR, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const tilt = motion?.leafCap?.angle || 0;
  const bandY = hy - 0.61 * headR;
  const outline = Math.max(0.85, lineWidth * 0.5);

  ctx.save();
  ctx.translate(hx, bandY);
  ctx.rotate(tilt);
  ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;

  ctx.beginPath();
  ctx.moveTo(-0.91 * headR, 0);
  ctx.quadraticCurveTo(-0.4 * headR, -0.86 * headR, 0.28 * headR, -1.61 * headR);
  ctx.quadraticCurveTo(0.45 * headR, -0.68 * headR, 0.9 * headR, 0);
  ctx.closePath();
  ctx.fillStyle = palette.jade;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0.24 * headR, -1.48 * headR);
  ctx.quadraticCurveTo(-0.06 * headR, -0.7 * headR, -0.05 * headR, 0);
  ctx.strokeStyle = palette.jadeDark;
  ctx.lineWidth = Math.max(0.75, lineWidth * 0.45);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0.1 * headR, -0.56 * headR);
  ctx.lineTo(-0.36 * headR, -0.82 * headR);
  ctx.moveTo(0.08 * headR, -0.32 * headR);
  ctx.lineTo(0.42 * headR, -0.62 * headR);
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-0.96 * headR, -0.17 * headR, 1.92 * headR, 0.3 * headR, 0.12 * headR);
  ctx.fillStyle = palette.cream;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;
  ctx.stroke();
  ctx.restore();
}

export const leafCapAccessory = headwearAccessory({
  id: "leaf-cap",
  label: "粽叶帽",
  headroom: 3.8,
  motionKey: "leafCap",
  draw: drawLeafCap,
});

function drawBunnyEars(context) {
  const { ctx, hx, hy, headR, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const tilt = motion?.ears?.angle || 0;
  const baseY = hy - 0.66 * headR;
  const outline = Math.max(0.8, lineWidth * 0.46);

  ctx.save();
  ctx.translate(hx, baseY);
  ctx.rotate(tilt);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 0.4 * headR, 0.08 * headR);
    ctx.rotate(side * (0.16 + tilt * 0.25));
    ctx.beginPath();
    ctx.ellipse(0, -1.13 * headR, 0.38 * headR, 1.35 * headR, 0, 0, Math.PI * 2);
    ctx.fillStyle = palette.cream;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = outline;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -1.18 * headR, 0.16 * headR, 0.88 * headR, 0, 0, Math.PI * 2);
    ctx.fillStyle = palette.pink;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export const bunnyEarsAccessory = headwearAccessory({
  id: "bunny-ears",
  label: "玉兔耳",
  headroom: 8.4,
  motionKey: "ears",
  draw: drawBunnyEars,
});

function drawZhuyuSprig(context) {
  const { ctx, hx, hy, headR, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const tilt = motion?.zhuyu?.angle || 0;
  const outline = Math.max(0.65, lineWidth * 0.38);

  ctx.save();
  ctx.translate(hx - 0.68 * headR, hy - 0.34 * headR);
  ctx.rotate(-0.24 + tilt);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;

  ctx.beginPath();
  ctx.moveTo(0, 0.28 * headR);
  ctx.quadraticCurveTo(-0.2 * headR, -0.54 * headR, 0.04 * headR, -1.36 * headR);
  ctx.moveTo(-0.12 * headR, -0.38 * headR);
  ctx.quadraticCurveTo(-0.56 * headR, -0.68 * headR, -0.68 * headR, -0.98 * headR);
  ctx.moveTo(-0.05 * headR, -0.72 * headR);
  ctx.quadraticCurveTo(0.32 * headR, -0.86 * headR, 0.46 * headR, -1.24 * headR);
  ctx.strokeStyle = palette.jadeDark;
  ctx.lineWidth = Math.max(0.9, 1.2 * context.S);
  ctx.stroke();

  for (const [x, y, rx, ry, rotation] of [
    [-0.25, -0.7, 0.2, 0.11, -0.45],
    [0.22, -0.9, 0.21, 0.11, 0.5],
    [-0.03, -1.12, 0.18, 0.1, -0.1],
  ]) {
    ctx.save();
    ctx.translate(x * headR, y * headR);
    ctx.rotate(rotation);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * headR, ry * headR, 0, 0, Math.PI * 2);
    ctx.fillStyle = palette.jade;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = outline;
    ctx.stroke();
    ctx.restore();
  }

  for (const [x, y, radius] of [
    [-0.62, -1.01, 0.16],
    [-0.34, -1.3, 0.15],
    [0.04, -1.46, 0.16],
    [0.43, -1.25, 0.15],
    [0.29, -1.04, 0.13],
  ]) {
    ctx.beginPath();
    ctx.arc(x * headR, y * headR, radius * headR, 0, Math.PI * 2);
    ctx.fillStyle = palette.red;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = outline;
    ctx.stroke();
  }
  ctx.restore();
}

export const zhuyuSprigAccessory = headwearAccessory({
  id: "zhuyu-sprig",
  label: "茱萸枝",
  headroom: 3.4,
  motionKey: "zhuyu",
  draw: drawZhuyuSprig,
});

function drawWizardHat(context) {
  const { ctx, hx, hy, headR, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const tilt = motion?.wizardHat?.angle || 0;
  const bandY = hy - 0.59 * headR;
  const outline = Math.max(0.85, lineWidth * 0.5);

  ctx.save();
  ctx.translate(hx, bandY);
  ctx.rotate(tilt);
  ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;

  ctx.beginPath();
  ctx.moveTo(-1.12 * headR, 0);
  ctx.quadraticCurveTo(-0.6 * headR, -1.42 * headR, 0.24 * headR, -1.95 * headR);
  ctx.quadraticCurveTo(0.8 * headR, -2.27 * headR, 1.02 * headR, -2.78 * headR);
  ctx.quadraticCurveTo(0.43 * headR, -2.48 * headR, 0.58 * headR, -1.48 * headR);
  ctx.quadraticCurveTo(0.74 * headR, -0.56 * headR, 1.12 * headR, 0);
  ctx.closePath();
  ctx.fillStyle = palette.purple;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-1.13 * headR, -0.2 * headR, 2.26 * headR, 0.35 * headR, 0.11 * headR);
  ctx.fillStyle = palette.orange;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;
  ctx.stroke();

  drawStar(ctx, 0.2 * headR, -0.91 * headR, 0.22 * headR, 0.09 * headR, 5, palette.gold, ink, Math.max(0.55, lineWidth * 0.34));
  ctx.beginPath();
  ctx.ellipse(0, 0.1 * headR, 1.15 * headR, 0.19 * headR, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.purpleDark;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export const wizardHatAccessory = headwearAccessory({
  id: "wizard-hat",
  label: "墨紫巫师帽",
  headroom: 8.2,
  motionKey: "wizardHat",
  draw: drawWizardHat,
});

function drawKnitHat(context) {
  const { ctx, hx, hy, headR, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const tilt = motion?.knitHat?.angle || 0;
  const bandY = hy - 0.64 * headR;
  const outline = Math.max(0.85, lineWidth * 0.5);

  ctx.save();
  ctx.translate(hx, bandY);
  ctx.rotate(tilt);
  ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;

  ctx.beginPath();
  ctx.ellipse(0, -0.03 * headR, 0.94 * headR, 0.98 * headR, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = palette.blue;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-0.99 * headR, -0.2 * headR, 1.98 * headR, 0.37 * headR, 0.11 * headR);
  ctx.fillStyle = palette.cream;
  ctx.fill();
  ctx.stroke();

  for (const x of [-0.55, -0.18, 0.18, 0.55]) {
    ctx.beginPath();
    ctx.moveTo(x * headR, -0.16 * headR);
    ctx.lineTo(x * headR, 0.13 * headR);
    ctx.strokeStyle = palette.creamDark;
    ctx.lineWidth = Math.max(0.55, lineWidth * 0.3);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0.22 * headR, -1.07 * headR, 0.27 * headR, 0, Math.PI * 2);
  ctx.fillStyle = palette.cream;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;
  ctx.stroke();
  ctx.restore();
}

export const knitHatAccessory = headwearAccessory({
  id: "knit-hat",
  label: "灰蓝针织帽",
  headroom: 5.2,
  motionKey: "knitHat",
  draw: drawKnitHat,
});
