import { clamp } from "../core/motion.js";
import { inkstonePalette } from "../core/palette.js";

export function createSantaHatState() {
  return { tilt: 0, velocity: 0, previousRotation: null };
}

export function updateSantaHatMotion(motion, { dt, S, reduce, state }) {
  if (!motion) return;
  if (reduce) {
    motion.tilt = 0;
    motion.velocity = 0;
    motion.previousRotation = state.rot;
    return;
  }

  const step = clamp(Number(dt) || 0, 0, 0.05);
  let rotationVelocity = 0;
  if (motion.previousRotation != null && step > 0) {
    const delta = Math.atan2(
      Math.sin(state.rot - motion.previousRotation),
      Math.cos(state.rot - motion.previousRotation),
    );
    rotationVelocity = clamp(delta / step, -12, 12);
  }
  motion.previousRotation = state.rot;

  const localVx = state.vx * state.dir;
  const target = clamp(
    -localVx / (260 * S) - state.vy / (1000 * S) - rotationVelocity * 0.03,
    -0.17,
    0.17,
  );
  motion.velocity += ((target - motion.tilt) * 42 - motion.velocity * 8.5) * step;
  motion.tilt += motion.velocity * step;
  motion.tilt = clamp(motion.tilt, -0.2, 0.2);
}

function hatTipRaw({ hx, hy, headR }) {
  return {
    x: hx - 0.96 * headR,
    y: hy - 1.68 * headR,
    pivotY: hy - 0.72 * headR,
  };
}

export function hatTip({ hx, hy, headR, motion }) {
  const raw = hatTipRaw({ hx, hy, headR });
  const hatMotion = motion?.hat ?? motion;
  const tilt = hatMotion?.tilt || 0;
  const c = Math.cos(tilt), sn = Math.sin(tilt);
  const dx = raw.x - hx, dy = raw.y - raw.pivotY;
  return {
    x: hx + dx * c - dy * sn,
    y: raw.pivotY + dx * sn + dy * c,
  };
}

export function drawSantaHat(context) {
  const { ctx, hx, hy, headR, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const hatMotion = motion?.hat ?? motion;
  const tilt = hatMotion?.tilt || 0;
  const bandY = hy - 0.72 * headR;
  const left = hx - 0.86 * headR;
  const right = hx + 0.86 * headR;
  const outline = Math.max(0.9, lineWidth * 0.5);

  ctx.save();
  ctx.translate(hx, bandY);
  ctx.rotate(tilt);
  ctx.translate(-hx, -bandY);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = outline;
  ctx.strokeStyle = ink;

  // A short cap curved toward the back of the head, ending at the bell anchor.
  ctx.beginPath();
  ctx.moveTo(left, bandY - 0.04 * headR);
  ctx.bezierCurveTo(
    hx - 0.8 * headR, hy - 1.18 * headR,
    hx - 0.3 * headR, hy - 1.58 * headR,
    hx - 0.96 * headR, hy - 1.68 * headR,
  );
  ctx.bezierCurveTo(
    hx - 0.54 * headR, hy - 1.42 * headR,
    hx + 0.42 * headR, hy - 1.3 * headR,
    right, bandY - 0.04 * headR,
  );
  ctx.closePath();
  ctx.fillStyle = palette.red;
  ctx.fill();
  ctx.stroke();

  // Warm paper brim. It is intentionally the only light band on the cap.
  const brimH = Math.max(1.2, 1.7 * context.S);
  ctx.beginPath();
  ctx.roundRect(
    hx - 0.9 * headR,
    bandY - brimH / 2,
    1.8 * headR,
    brimH,
    brimH / 2,
  );
  ctx.fillStyle = palette.trim;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export const santaHatAccessory = Object.freeze({
  id: "santa-hat",
  label: "圣诞帽",
  slot: "headwear",
  anchor: "head",
  priority: 10,
  headroom: ({ S }) => 5.5 * S,
  createState: () => ({ hat: createSantaHatState() }),
  updateMotion(context) {
    updateSantaHatMotion(context.motion.hat, context);
  },
  layers: Object.freeze([
    Object.freeze({ stage: "headwear", draw: drawSantaHat }),
  ]),
});
