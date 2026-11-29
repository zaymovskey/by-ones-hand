/** Свести угол к (-π, π]. */
export function wrapAngle(angle: number): number {
  const wrapped = ((angle + Math.PI) % (Math.PI * 2)) - Math.PI;
  return wrapped <= -Math.PI ? wrapped + Math.PI * 2 : wrapped;
}

export function clampAngle(angle: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, angle));
}
