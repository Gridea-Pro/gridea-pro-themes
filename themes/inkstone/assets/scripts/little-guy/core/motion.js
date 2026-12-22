export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const frameDt = (dt) => clamp(Number(dt) || 0, 0, 0.05);

// Follow a target angle with a velocity term so accessories settle instead of
// snapping between poses. Returns [angle, angularVelocity].
export function followAngle(angle, velocity, target, stiffness, damping, dt) {
  const step = frameDt(dt);
  velocity += ((target - angle) * stiffness - velocity * damping) * step;
  angle += velocity * step;
  return [angle, velocity];
}
