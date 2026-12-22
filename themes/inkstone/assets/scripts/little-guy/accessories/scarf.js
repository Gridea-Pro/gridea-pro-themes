import { clamp, followAngle, frameDt } from "../core/motion.js";
import { inkstonePalette } from "../core/palette.js";

export function createScarfState() {
  return { angle: 0, velocity: 0, phase: 0 };
}

export function updateScarfMotion(motion, { dt, S, reduce, state }) {
  if (!motion) return;
  if (reduce) {
    motion.angle = 0;
    motion.velocity = 0;
    return;
  }

  const step = frameDt(dt);
  const localVx = state.vx * state.dir;
  let target = -localVx / (420 * S) - state.vy / (1600 * S);
  // Poses that turn or jerk the body give the cloth its own little gust;
  // walking, running and flying above use their real velocity instead.
  if (state.mode === "idle") {
    if (state.kind === "dance") target += Math.sin(state.t * 9) * 0.24 + Math.sin(state.t * 4.5) * 0.08;
    else if (state.kind === "stretch") target += Math.sin(state.modeT * 2.4) * 0.15;
    else if (state.kind === "sneeze" && state.modeT > 0.95 && state.modeT < 1.35) {
      target -= Math.sin(clamp((state.modeT - 0.95) / 0.4, 0, 1) * Math.PI) * 0.34;
    } else if (state.kind === "sleep") target += Math.sin(state.t * 1.65) * 0.035;
  }
  target = clamp(target, -0.42, 0.42);
  [motion.angle, motion.velocity] = followAngle(
    motion.angle,
    motion.velocity,
    target,
    22,
    6.5,
    step,
  );
  const speed = Math.hypot(state.vx, state.vy);
  motion.phase += step * (2.8 + speed / (110 * S));
}

function bandGeometry({ neckX, neckY, pose, S }) {
  const centerY = neckY + 0.35 * S;
  const cos = Math.cos(pose.lean), sin = Math.sin(pose.lean);
  const dx = -3.45 * S, dy = 0.35 * S;
  return {
    centerX: neckX,
    centerY,
    cos,
    sin,
    tailX: neckX + dx * cos - dy * sin,
    tailY: centerY + dx * sin + dy * cos,
  };
}

export function drawScarfTail(context, colors = {}) {
  const { ctx, pose, state, S, ink, reduce, motion } = context;
  const palette = inkstonePalette();
  const main = palette[colors.main || "red"];
  const dark = palette[colors.dark || "redDark"];
  const anchor = bandGeometry(context);
  const scarfMotion = motion?.scarf ?? motion;
  const shortened = state.mode === "climb" || state.mode === "held";
  const length = 6.2 * S * (shortened ? 0.55 : 1);
  const speed = Math.hypot(state.vx || 0, state.vy || 0);
  const flutter = 1 + clamp(speed / (180 * S), 0, 0.85);
  const sway = reduce || !scarfMotion ? 0 : Math.sin(scarfMotion.phase) * 0.2 * S * flutter;
  const angle = pose.lean + (reduce || !scarfMotion ? 0 : scarfMotion.angle);

  ctx.save();
  ctx.translate(anchor.tailX, anchor.tailY);
  ctx.rotate(angle);
  ctx.lineCap = ctx.lineJoin = "round";

  const tail = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(
      -0.14 * length, 0.4 * length,
      -0.48 * length, 0.82 * length,
      -0.9 * length, 0.98 * length + sway,
    );
  };

  tail();
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.1, 3.1 * S);
  ctx.stroke();

  tail();
  ctx.strokeStyle = main;
  ctx.lineWidth = Math.max(1.05, 2.25 * S);
  ctx.stroke();

  // A restrained deep-red lower edge keeps the folded ribbon legible at 40px.
  if (S >= 0.95) {
    ctx.beginPath();
    ctx.moveTo(-0.2 * length, 0.52 * length);
    ctx.quadraticCurveTo(-0.5 * length, 0.87 * length, -0.84 * length, 0.99 * length + sway);
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(0.6, 0.5 * S);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawScarfBand(context, colors = {}) {
  const { ctx, pose, S, ink, lineWidth } = context;
  const palette = inkstonePalette();
  const main = palette[colors.main || "red"];
  const dark = palette[colors.dark || "redDark"];
  const anchor = bandGeometry(context);
  const width = 10.4 * S;
  const height = 2.65 * S;
  const outline = Math.max(0.85, lineWidth * 0.5);

  ctx.save();
  ctx.translate(anchor.centerX, anchor.centerY);
  ctx.rotate(pose.lean);
  ctx.beginPath();
  ctx.roundRect(-width / 2, -height / 2, width, height, height / 2);
  ctx.fillStyle = main;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = outline;
  ctx.stroke();

  if (S >= 0.95) {
    ctx.beginPath();
    ctx.moveTo(-width / 2 + height / 2, height * 0.23);
    ctx.lineTo(width / 2 - height / 2, height * 0.23);
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(0.6, 0.48 * S);
    ctx.stroke();
  }
  ctx.restore();
}

export function createScarfAccessory({
  id = "scarf",
  label = "红围巾",
  slot = "neckwear",
  priority = 10,
  colors = { main: "red", dark: "redDark" },
} = {}) {
  return Object.freeze({
    id,
    label,
    slot,
    anchor: "neck",
    priority,
    createState: () => ({ scarf: createScarfState() }),
    updateMotion(context) {
      updateScarfMotion(context.motion.scarf, context);
    },
    layers: Object.freeze([
      Object.freeze({ stage: "behind", order: 0, draw: (context) => drawScarfTail(context, colors) }),
      Object.freeze({ stage: "neckwear", order: 0, draw: (context) => drawScarfBand(context, colors) }),
    ]),
  });
}

export const scarfAccessory = createScarfAccessory();
