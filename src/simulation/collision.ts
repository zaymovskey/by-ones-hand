/**
 * Пересечение двух повёрнутых прямоугольников (OBB).
 * Стандартный приём: теорема разделяющих осей (SAT) в 2D.
 */
export interface Obb {
  /** Центр в мире. */
  readonly x: number;
  readonly y: number;
  /** Половина длины вдоль локальной оси X (для тела — глубина/2). */
  readonly halfWidth: number;
  /** Половина длины вдоль локальной оси Y (для тела — плечи/2). */
  readonly halfHeight: number;
  /** Поворот в мире, радианы. */
  readonly angle: number;
}

interface Axis {
  readonly x: number;
  readonly y: number;
}

function axesOf(box: Obb): [Axis, Axis] {
  const c = Math.cos(box.angle);
  const s = Math.sin(box.angle);
  return [
    { x: c, y: s },
    { x: -s, y: c },
  ];
}

function project(box: Obb, axis: Axis): { min: number; max: number } {
  const [axisX, axisY] = axesOf(box);
  const center = box.x * axis.x + box.y * axis.y;
  const radius =
    Math.abs(axisX.x * axis.x + axisX.y * axis.y) * box.halfWidth +
    Math.abs(axisY.x * axis.x + axisY.y * axis.y) * box.halfHeight;
  return { min: center - radius, max: center + radius };
}

function overlaps(
  a: { min: number; max: number },
  b: { min: number; max: number },
): boolean {
  return a.max >= b.min && b.max >= a.min;
}

/** true, если два повёрнутых прямоугольника пересекаются. */
export function obbIntersects(a: Obb, b: Obb): boolean {
  const axes = [...axesOf(a), ...axesOf(b)];
  for (const axis of axes) {
    if (!overlaps(project(a, axis), project(b, axis))) {
      return false;
    }
  }
  return true;
}
