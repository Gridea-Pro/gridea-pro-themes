import { clamp, followAngle, frameDt } from "../core/motion.js";

const ARM_SEGMENT = 6.5;

export function createSwayState() {
  return { angle: 0, velocity: 0, phase: 0 };
}

export function updateSwayMotion(motion, { dt, S, reduce, state }, {
  maxAngle = 0.18,
  stiffness = 24,
  damping = 6.5,
  speed = 380,
  phaseRate = 2.4,
} = {}) {
  if (!motion) return;
  if (reduce) {
    motion.angle = 0;
    motion.velocity = 0;
    return;
  }

  const step = frameDt(dt);
  const localVx = state.vx * state.dir;
  const target = clamp(
    -localVx / (speed * S) - state.vy / (1600 * S),
    -maxAngle,
    maxAngle,
  );
  [motion.angle, motion.velocity] = followAngle(
    motion.angle,
    motion.velocity,
    target,
    stiffness,
    damping,
    step,
  );
  motion.phase += step * (phaseRate + Math.hypot(state.vx, state.vy) / (260 * S));
}

export function handPositions(context) {
  const { pose, S, shoulderX = 0, shoulderY = -9.5 * S } = context;
  const arms = Array.isArray(pose?.arms) && pose.arms.length >= 2
    ? pose.arms
    : [[0.12, 0.15], [-0.12, 0.15]];
  const upper = ARM_SEGMENT * S;
  const fore = ARM_SEGMENT * S;
  return arms.slice(0, 2).map(([shoulderAngle, elbowAngle]) => {
    const elbowX = shoulderX + upper * Math.sin(shoulderAngle);
    const elbowY = shoulderY + upper * Math.cos(shoulderAngle);
    return {
      x: elbowX + fore * Math.sin(shoulderAngle + elbowAngle),
      y: elbowY + fore * Math.cos(shoulderAngle + elbowAngle),
    };
  });
}

export function frontHand(context) {
  const hands = handPositions(context);
  return hands[0].x >= hands[1].x ? hands[0] : hands[1];
}

export function outlineWidth(lineWidth, minimum = 0.8, scale = 0.5) {
  return Math.max(minimum, lineWidth * scale);
}
