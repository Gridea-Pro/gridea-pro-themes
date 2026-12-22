import { clamp, followAngle } from "../core/motion.js";
import { inkstonePalette } from "../core/palette.js";
import {
  createSwayState,
  frontHand,
  outlineWidth,
  updateSwayMotion,
} from "./helpers.js";

function drawFivePointStar(ctx, x, y, outer, inner, color, ink, lineWidth) {
  ctx.beginPath();
  for (let index = 0; index < 10; index += 1) {
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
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

function drawHeart(ctx, x, y, size, color, ink, lineWidth) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.72);
  ctx.bezierCurveTo(
    x - size * 1.2, y - size * 0.12,
    x - size * 0.56, y - size * 0.92,
    x, y - size * 0.35,
  );
  ctx.bezierCurveTo(
    x + size * 0.56, y - size * 0.92,
    x + size * 1.2, y - size * 0.12,
    x, y + size * 0.72,
  );
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function drawLantern(context) {
  const { ctx, S, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const hand = frontHand(context);
  const tilt = motion?.lantern?.angle || 0;
  const outline = outlineWidth(lineWidth, 0.85, 0.5);

  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(tilt * 0.55);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 4.25 * S);
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-1.05 * S, 4.05 * S, 2.1 * S, 0.62 * S, 0.2 * S);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 7.2 * S, 2.22 * S, 2.7 * S, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.red;
  ctx.fill();
  ctx.stroke();

  for (const x of [-1.0, 0, 1.0]) {
    ctx.beginPath();
    ctx.moveTo(x * S, 4.72 * S);
    ctx.quadraticCurveTo(x * 0.55 * S, 7.2 * S, x * S, 9.68 * S);
    ctx.strokeStyle = palette.redDark;
    ctx.lineWidth = Math.max(0.65, lineWidth * 0.36);
    ctx.stroke();
  }

  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;
  ctx.beginPath();
  ctx.roundRect(-1.0 * S, 9.55 * S, 2.0 * S, 0.62 * S, 0.2 * S);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.stroke();

  for (const x of [-0.48, 0, 0.48]) {
    ctx.beginPath();
    ctx.moveTo(x * S, 10.17 * S);
    ctx.quadraticCurveTo(x * 1.1 * S, 11.35 * S, x * 0.72 * S, 12.35 * S);
    ctx.strokeStyle = x === 0 ? palette.gold : palette.red;
    ctx.lineWidth = Math.max(0.75, 1.1 * S);
    ctx.stroke();
  }
  ctx.restore();
}

export const lanternAccessory = Object.freeze({
  id: "lantern",
  label: "朱砂小灯笼",
  slot: "handheld",
  anchor: "hand",
  priority: 10,
  createState: () => ({ lantern: createSwayState() }),
  updateMotion(context) {
    updateSwayMotion(context.motion.lantern, context, { maxAngle: 0.3, stiffness: 18, damping: 5.5 });
  },
  layers: Object.freeze([
    Object.freeze({ stage: "handheld", draw: drawLantern }),
  ]),
});

export function drawLoveLetter(context) {
  const { ctx, pose, S, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const hand = frontHand(context);
  const tilt = motion?.letter?.angle || 0;
  const outline = outlineWidth(lineWidth, 0.8, 0.46);

  ctx.save();
  ctx.translate(hand.x + 2.25 * S, hand.y - 1.25 * S);
  ctx.rotate(-0.16 + pose.lean * 0.6 + tilt * 0.5);
  ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;

  ctx.beginPath();
  ctx.roundRect(-2.65 * S, -1.8 * S, 5.3 * S, 3.5 * S, 0.35 * S);
  ctx.fillStyle = palette.trim;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-2.55 * S, -1.62 * S);
  ctx.lineTo(0, 0.4 * S);
  ctx.lineTo(2.55 * S, -1.62 * S);
  ctx.strokeStyle = palette.pinkDark;
  ctx.lineWidth = Math.max(0.7, lineWidth * 0.4);
  ctx.stroke();

  drawHeart(ctx, 0, 0.25 * S, 0.72 * S, palette.pink, ink, Math.max(0.65, lineWidth * 0.36));
  ctx.restore();
}

export const loveLetterAccessory = Object.freeze({
  id: "love-letter",
  label: "小情书",
  slot: "handheld",
  anchor: "hand",
  priority: 10,
  createState: () => ({ letter: createSwayState() }),
  updateMotion(context) {
    updateSwayMotion(context.motion.letter, context, { maxAngle: 0.16, stiffness: 24 });
  },
  layers: Object.freeze([
    Object.freeze({ stage: "handheld", draw: drawLoveLetter }),
  ]),
});

function umbrellaGeometry(context) {
  const { hx, hy, headR } = context;
  return {
    x: hx + 1.45 * headR,
    y: hy - 2.42 * headR,
    halfWidth: 2.35 * headR,
    rise: 0.72 * headR,
  };
}

function drawUmbrellaCanopy(context) {
  const { ctx, pose, S, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const hand = frontHand(context);
  const geometry = umbrellaGeometry(context);
  const tilt = (motion?.umbrella?.angle || 0) * 0.45 + pose.lean * 0.55;
  const outline = outlineWidth(lineWidth, 0.85, 0.48);

  ctx.save();
  ctx.translate(geometry.x, geometry.y);
  ctx.rotate(tilt);
  ctx.lineCap = ctx.lineJoin = "round";

  // Shaft first, so the canopy rim sits cleanly over it.
  ctx.save();
  ctx.translate(-geometry.x, -geometry.y);
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.lineTo(geometry.x, geometry.y - geometry.rise * 0.2);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.05, 2.2 * S);
  ctx.stroke();
  ctx.strokeStyle = palette.blueDark;
  ctx.lineWidth = Math.max(0.65, 1.25 * S);
  ctx.stroke();
  ctx.restore();

  const left = -geometry.halfWidth;
  const right = geometry.halfWidth;
  ctx.beginPath();
  ctx.moveTo(left, 0);
  ctx.quadraticCurveTo(left * 0.56, -geometry.rise, 0, -geometry.rise);
  ctx.quadraticCurveTo(right * 0.56, -geometry.rise, right, 0);
  for (let index = 4; index > 0; index -= 1) {
    const x1 = left + (right - left) * (index / 4);
    const x0 = left + (right - left) * ((index - 1) / 4);
    ctx.quadraticCurveTo((x0 + x1) / 2, geometry.rise * 0.13, x0, 0);
  }
  ctx.closePath();
  ctx.fillStyle = palette.slate;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;
  ctx.stroke();

  ctx.strokeStyle = palette.blueDark;
  ctx.lineWidth = Math.max(0.6, lineWidth * 0.34);
  for (const fraction of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(0, -geometry.rise);
    ctx.quadraticCurveTo(fraction * geometry.halfWidth, -geometry.rise * 0.28, fraction * geometry.halfWidth * 1.25, 0);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, -geometry.rise, 0.3 * S, 0, Math.PI * 2);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;
  ctx.stroke();
  ctx.restore();
}

function drawUmbrellaHandle(context) {
  const { ctx, S, ink, lineWidth } = context;
  const palette = inkstonePalette();
  const hand = frontHand(context);
  const outline = outlineWidth(lineWidth, 0.7, 0.4);

  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, -2.2 * S);
  ctx.quadraticCurveTo(0.1 * S, 1.25 * S, -1.15 * S, 1.2 * S);
  ctx.quadraticCurveTo(-2.0 * S, 1.12 * S, -1.65 * S, 0.25 * S);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.3, 2.65 * S);
  ctx.stroke();
  ctx.strokeStyle = palette.brown;
  ctx.lineWidth = Math.max(0.8, 1.55 * S);
  ctx.stroke();
  ctx.restore();
}

export const umbrellaAccessory = Object.freeze({
  id: "paper-umbrella",
  label: "青灰纸伞",
  slot: "handheld",
  anchor: "hand",
  priority: 10,
  headroom: ({ S }) => 6.5 * S,
  createState: () => ({ umbrella: createSwayState() }),
  updateMotion(context) {
    updateSwayMotion(context.motion.umbrella, context, { maxAngle: 0.2, stiffness: 18 });
  },
  layers: Object.freeze([
    Object.freeze({ stage: "behind", order: 10, draw: drawUmbrellaCanopy }),
    Object.freeze({ stage: "handheld", order: 5, draw: drawUmbrellaHandle }),
  ]),
});

export function drawPinwheel(context) {
  const { ctx, S, ink, lineWidth, motion, reduce } = context;
  const palette = inkstonePalette();
  const hand = frontHand(context);
  const phase = reduce ? 0 : (motion?.pinwheel?.phase || 0) * 2.3;
  const stickX = hand.x + 1.95 * S;
  const centerY = hand.y - 9.3 * S;
  const radius = 2.25 * S;
  const outline = outlineWidth(lineWidth, 0.72, 0.4);

  ctx.save();
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.lineTo(stickX, centerY);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.0, 2.05 * S);
  ctx.stroke();
  ctx.strokeStyle = palette.brown;
  ctx.lineWidth = Math.max(0.65, 1.15 * S);
  ctx.stroke();

  ctx.translate(stickX, centerY);
  ctx.rotate(phase);
  const colors = [palette.jade, palette.orange, palette.pink, palette.gold];
  for (let index = 0; index < 4; index += 1) {
    const angle = index * Math.PI / 2;
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(radius * 0.7, -radius * 0.58, radius, 0);
    ctx.quadraticCurveTo(radius * 0.5, radius * 0.08, 0, 0);
    ctx.closePath();
    ctx.fillStyle = colors[index];
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = outline;
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 0.36 * S, 0, Math.PI * 2);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;
  ctx.stroke();
  ctx.restore();
}

export const pinwheelAccessory = Object.freeze({
  id: "pinwheel",
  label: "小风车",
  slot: "handheld",
  anchor: "hand",
  priority: 10,
  createState: () => ({ pinwheel: createSwayState() }),
  updateMotion(context) {
    updateSwayMotion(context.motion.pinwheel, context, { maxAngle: 0.18, phaseRate: 4.2 });
  },
  layers: Object.freeze([
    Object.freeze({ stage: "handheld", draw: drawPinwheel }),
  ]),
});

export function drawQixiStar(context) {
  const { ctx, hx, hy, headR, S, ink, lineWidth, motion, reduce } = context;
  const palette = inkstonePalette();
  const hand = frontHand(context);
  const phase = motion?.qixiStar?.phase || 0;
  const drift = reduce ? 0 : Math.sin(phase * 1.35);
  const starX = hx + 1.85 * headR + drift * 0.28 * S;
  const starY = hy - 1.38 * headR + (reduce ? 0 : Math.cos(phase * 1.1) * 0.16 * S);
  const radius = 0.62 * headR;

  ctx.save();
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.bezierCurveTo(
    hand.x + 1.8 * S, hand.y - 3.6 * S,
    starX - 2.2 * S, starY + 2.7 * S,
    starX - radius * 0.7, starY + radius * 0.5,
  );
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(0.95, 1.95 * S);
  ctx.stroke();
  ctx.strokeStyle = palette.red;
  ctx.lineWidth = Math.max(0.62, 1.12 * S);
  ctx.stroke();

  drawFivePointStar(
    ctx,
    starX,
    starY,
    radius,
    radius * 0.44,
    palette.gold,
    ink,
    outlineWidth(lineWidth, 0.7, 0.38),
  );
  ctx.beginPath();
  ctx.arc(starX - radius * 0.2, starY - radius * 0.14, radius * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = palette.trim;
  ctx.fill();
  ctx.restore();
}

export const qixiStarAccessory = Object.freeze({
  id: "qixi-star",
  label: "红线金星",
  slot: "handheld",
  anchor: "hand",
  priority: 10,
  createState: () => ({ qixiStar: createSwayState() }),
  updateMotion(context) {
    updateSwayMotion(context.motion.qixiStar, context, { maxAngle: 0.12, phaseRate: 2.2 });
  },
  layers: Object.freeze([
    Object.freeze({ stage: "handheld", draw: drawQixiStar }),
  ]),
});

export function drawMooncake(context) {
  const { ctx, S, ink, lineWidth, motion, pose } = context;
  const palette = inkstonePalette();
  const hand = frontHand(context);
  const tilt = motion?.mooncake?.angle || 0;
  const outline = outlineWidth(lineWidth, 0.8, 0.46);

  ctx.save();
  ctx.translate(hand.x + 2.35 * S, hand.y - 1.0 * S);
  ctx.rotate(-0.12 + pose.lean * 0.5 + tilt * 0.4);
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;

  ctx.beginPath();
  ctx.ellipse(0, 0, 2.25 * S, 2.0 * S, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.orangeDark;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, -0.08 * S, 1.62 * S, 1.42 * S, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = palette.brownDark;
  ctx.lineWidth = Math.max(0.65, 0.72 * S);
  for (let index = 0; index < 4; index += 1) {
    const angle = index * Math.PI / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 0.32 * S, -0.08 * S + Math.sin(angle) * 0.28 * S);
    ctx.quadraticCurveTo(
      Math.cos(angle) * 0.92 * S, -0.08 * S + Math.sin(angle) * 0.82 * S,
      Math.cos(angle) * 1.22 * S, -0.08 * S + Math.sin(angle) * 1.04 * S,
    );
    ctx.stroke();
  }
  ctx.restore();
}

export const mooncakeAccessory = Object.freeze({
  id: "mooncake",
  label: "小月饼",
  slot: "handheld",
  anchor: "hand",
  priority: 10,
  createState: () => ({ mooncake: createSwayState() }),
  updateMotion(context) {
    updateSwayMotion(context.motion.mooncake, context, { maxAngle: 0.16 });
  },
  layers: Object.freeze([
    Object.freeze({ stage: "handheld", draw: drawMooncake }),
  ]),
});

export function drawDoubleNinthStaff(context) {
  const { ctx, S, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const hand = frontHand(context);
  const tilt = (motion?.staff?.angle || 0) * 0.42;
  const x = hand.x + 2.05 * S;
  const top = hand.y - 10.2 * S;
  const bottom = 13.0 * S;
  const outline = outlineWidth(lineWidth, 0.72, 0.4);

  ctx.save();
  ctx.translate(x, bottom);
  ctx.rotate(tilt);
  ctx.translate(0, -bottom);
  ctx.lineCap = ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(0, bottom);
  ctx.lineTo(0, top + 2.1 * S);
  ctx.quadraticCurveTo(0, top, 1.2 * S, top + 0.2 * S);
  ctx.quadraticCurveTo(2.0 * S, top + 0.42 * S, 1.78 * S, 1.15 * S + top);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.2, 2.45 * S);
  ctx.stroke();
  ctx.strokeStyle = palette.brown;
  ctx.lineWidth = Math.max(0.75, 1.45 * S);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0.16 * S, top + 2.8 * S);
  ctx.quadraticCurveTo(1.15 * S, top + 3.55 * S, 0.9 * S, top + 4.6 * S);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(0.9, 1.8 * S);
  ctx.stroke();
  ctx.strokeStyle = palette.red;
  ctx.lineWidth = Math.max(0.58, 1.05 * S);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, top + 2.75 * S);
  ctx.quadraticCurveTo(1.7 * S, top + 3.25 * S, 1.25 * S, top + 4.7 * S);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(0.85, 1.65 * S);
  ctx.stroke();
  ctx.strokeStyle = palette.red;
  ctx.lineWidth = Math.max(0.55, 0.95 * S);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, top + 2.75 * S, 0.48 * S, 0, Math.PI * 2);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;
  ctx.stroke();
  ctx.restore();
}

export const doubleNinthStaffAccessory = Object.freeze({
  id: "double-ninth-staff",
  label: "重阳登山杖",
  slot: "handheld",
  anchor: "hand",
  priority: 10,
  createState: () => ({ staff: createSwayState() }),
  updateMotion(context) {
    updateSwayMotion(context.motion.staff, context, { maxAngle: 0.12 });
  },
  layers: Object.freeze([
    Object.freeze({ stage: "handheld", draw: drawDoubleNinthStaff }),
  ]),
});
