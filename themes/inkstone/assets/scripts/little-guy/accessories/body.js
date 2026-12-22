// Shared Inky body. The skeleton, proportions, head, and limbs stay owned by
// the engine; this short paper oval is the one body shape used by every skin.
export function drawBody({ ctx, paper, ink, S, lineWidth }) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -5.8 * S, 3.6 * S, 5.3 * S, 0, 0, Math.PI * 2);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}
