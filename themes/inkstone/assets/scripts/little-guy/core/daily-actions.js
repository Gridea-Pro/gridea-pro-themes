// The small, repeatable repertoire he returns to between idle moments.
// Exploration behaviors remain separate; these six are the familiar daily loop.
export const DAILY_ACTIONS = Object.freeze([
  "walk",
  "run",
  "sit",
  "wave",
  "stretch",
  "dance",
]);

const clamp01 = (value) => Math.max(0, Math.min(1, value));

export function dailyActionWeights({
  energy = 0.5,
  canRun = true,
  canSit = true,
  canFidget = true,
} = {}) {
  const e = clamp01(Number.isFinite(energy) ? energy : 0.5);
  return [
    { action: "walk", weight: 1.8 },
    { action: "run", weight: canRun ? 0.75 + 0.85 * e : 0 },
    { action: "sit", weight: canSit ? 1.55 - 0.65 * e : 0 },
    { action: "wave", weight: 1 },
    { action: "stretch", weight: canFidget ? 0.85 + 0.55 * (1 - e) : 0 },
    { action: "dance", weight: canFidget ? 0.6 + 1.05 * e : 0 },
  ];
}

export function chooseDailyAction(options = {}, random = Math.random) {
  const choices = dailyActionWeights(options).filter(({ weight }) => weight > 0);
  const total = choices.reduce((sum, choice) => sum + choice.weight, 0);
  const roll = clamp01(Number(random())) * total;
  let cursor = 0;
  for (const choice of choices) {
    cursor += choice.weight;
    if (roll < cursor) return choice.action;
  }
  return choices[choices.length - 1]?.action ?? "walk";
}
