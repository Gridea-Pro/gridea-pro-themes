import { clamp } from "../core/motion.js";
import { inkstonePalette } from "../core/palette.js";
import { hatTip } from "./santa-hat.js";

export function createBellState() {
  return { lag: 0 };
}

export function updateBellMotion(motion, { dt, S, reduce, state }) {
  if (!motion) return;
  if (reduce) {
    motion.lag = 0;
    return;
  }

  const step = clamp(Number(dt) || 0, 0, 0.05);
  const localVx = state.vx * state.dir;
  const target = clamp(
    -localVx / (900 * S) - state.vy / (1800 * S),
    -0.22,
    0.22,
  );
  const follow = 1 - Math.exp(-12 * step);
  motion.lag += (target - motion.lag) * follow;
}

export function drawBell(context) {
  const { ctx, S, ink, lineWidth, motion } = context;
  const palette = inkstonePalette();
  const bellMotion = motion?.bell ?? motion;
  const tip = hatTip(context);
  const radius = Math.max(1.1, 1.85 * S);
  const centerY = radius + 0.35 * S;
  const outline = Math.max(0.7, lineWidth * 0.42);

  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(bellMotion?.lag || 0);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = ink;

  ctx.lineWidth = Math.max(0.65, lineWidth * 0.38);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, centerY - radius + 0.1 * S);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = palette.gold;
  ctx.fill();
  ctx.lineWidth = outline;
  ctx.stroke();

  // One small vertical opening; no shading or texture.
  ctx.lineWidth = Math.max(0.65, 0.65 * S);
  ctx.beginPath();
  ctx.moveTo(0, centerY - 0.2 * radius);
  ctx.lineTo(0, centerY + 0.42 * radius);
  ctx.stroke();
  ctx.restore();
}

export const bellAccessory = Object.freeze({
  id: "bell",
  label: "金铃铛",
  slot: "charm",
  anchor: "santa-hat-tip",
  priority: 10,
  requires: Object.freeze(["santa-hat"]),
  createState: () => ({ bell: createBellState() }),
  updateMotion(context) {
    updateBellMotion(context.motion.bell, context);
  },
  layers: Object.freeze([
    Object.freeze({ stage: "charm", draw: drawBell }),
  ]),
});
