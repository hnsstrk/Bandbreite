/** Kleine Zeichenhilfen für Szenen: Pfade in CSS-Pixeln, ohne DOM. */

export type Point = readonly [x: number, y: number];

/** Verhältnis von halber Breite zur Länge einer Pfeilspitze */
const HEAD_SLIMNESS = 0.42;
/** Kürzere Pfeile bekommen eine kleinere Spitze. */
const HEAD_SHARE = 0.6;

const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** Linienzug durch alle Punkte; mit `closed` als Fläche. */
export function linePath(points: readonly Point[], closed = false): string {
  if (points.length === 0) return '';
  return `M${points.map(at).join('L')}${closed ? 'Z' : ''}`;
}

/** Pfeil als Schaft und gefüllte Spitze; unter 1 px Länge leer. */
export function arrowPath(from: Point, to: Point, head = 9): { shaft: string; tip: string } {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy);
  if (!(length >= 1)) return { shaft: '', tip: '' };
  const size = Math.min(head, length * HEAD_SHARE);
  const [ux, uy] = [dx / length, dy / length];
  const base: Point = [to[0] - ux * size, to[1] - uy * size];
  const half = size * HEAD_SLIMNESS;
  return {
    shaft: linePath([from, base]),
    tip: linePath(
      [to, [base[0] - uy * half, base[1] + ux * half], [base[0] + uy * half, base[1] - ux * half]],
      true
    )
  };
}

/**
 * Kreisbogen um `center`. Winkel in Grad, 0° nach rechts, gegen den
 * Uhrzeigersinn positiv — wie in der Mathematik.
 */
export function arcPath(center: Point, radius: number, fromDeg: number, toDeg: number): string {
  const point = (deg: number): Point => {
    const angle = (deg * Math.PI) / 180;
    return [center[0] + radius * Math.cos(angle), center[1] - radius * Math.sin(angle)];
  };
  const large = Math.abs(toDeg - fromDeg) > 180 ? 1 : 0;
  const sweep = toDeg > fromDeg ? 0 : 1;
  return `M${at(point(fromDeg))}A${radius.toFixed(1)} ${radius.toFixed(1)} 0 ${large} ${sweep} ${at(point(toDeg))}`;
}
