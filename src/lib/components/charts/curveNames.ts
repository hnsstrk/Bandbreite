/**
 * Namen neben Kurven, die sich am rechten Ende decken: Gesucht wird die Stelle,
 * an der der Name über oder unter seiner Kurve steht und sonst nichts berührt.
 */
import type { Box } from '$lib/components/plot/labels';

/** Punkt in Pixeln */
interface Point {
  x: number;
  y: number;
}

export interface CurveName {
  id: string;
  text: string;
  /** Textbreite in px */
  width: number;
  /** Eigene Kurve, nach x geordnet; `NaN` in y unterbricht sie */
  points: readonly Point[];
  /** Gewünschter linker Rand des Textes */
  x: number;
}

export interface PlacedCurveName {
  id: string;
  text: string;
  /** Linker Rand und Grundlinie */
  x: number;
  y: number;
  box: Box;
}

const LINE_HEIGHT = 16;
const ASCENT = 12;
/** Abstände zwischen Kurve und Text, der kleinste zuerst */
const GAPS = [5, 12, 20, 28];
const STEP = 8;
const PADDING = 2;
/** Aufschlag je px, um den die Kurve unter dem Namen steigt oder fällt */
const SLOPE_COST = 0.5;
/** Aufschlag je px Abstand über den kleinsten hinaus */
const GAP_COST = 3;
/** Läuft eine zweite Kurve so dicht daneben, wäre unklar, wem der Name gehört. */
const TWIN_DISTANCE = 12;
const TWIN_COST = 120;
/** Steht eine fremde Kurve zwischen Name und Kurve, gehört der Name scheinbar zu ihr. */
const BETWEEN_COST = 600;
/** Aufschlag je berührtem Kurvenkasten: nur wenn sonst keine Stelle eindeutig ist */
const CROSSING_COST = 100;

const overlaps = (a: Box, b: Box): boolean =>
  a.x0 - PADDING < b.x1 && a.x1 + PADDING > b.x0 && a.y0 - PADDING < b.y1 && a.y1 + PADDING > b.y0;

/** Höchster und tiefster Punkt der Kurve zwischen `from` und `to`; `null`, wenn sie dort fehlt */
function reach(points: readonly Point[], from: number, to: number) {
  let min = Infinity;
  let max = -Infinity;
  let covered = false;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    if (b.x < from || a.x > to) continue;
    if (!Number.isFinite(a.y) || !Number.isFinite(b.y)) return null;
    const at = (x: number) => (b.x === a.x ? b.y : a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x));
    const ends = [at(Math.max(a.x, from)), at(Math.min(b.x, to))];
    min = Math.min(min, ...ends);
    max = Math.max(max, ...ends);
    covered = true;
  }
  const spans = covered && points[0].x <= from && points[points.length - 1].x >= to;
  return spans ? { min, max } : null;
}

/**
 * Setzt die Namen der Reihe nach. Ist nirgends alles frei, kreuzt der Name so wenig
 * Kurve wie möglich; ein anderer Name bleibt tabu. Ist die Kurve kürzer als ihr Name,
 * fehlt er im Ergebnis. `obstacles`: Kästen aller Kurven.
 */
export function placeCurveNames(
  names: readonly CurveName[],
  bounds: Box,
  obstacles: readonly Box[]
): PlacedCurveName[] {
  const texts: Box[] = [];
  return names.flatMap((name) => {
    const candidates: { box: Box; cost: number }[] = [];
    for (let x0 = bounds.x0; x0 + name.width <= bounds.x1; x0 += STEP) {
      const x1 = x0 + name.width;
      const own = reach(name.points, x0, x1);
      if (!own) continue;
      const others = names.flatMap((other) =>
        other === name ? [] : (reach(other.points, x0, x1) ?? [])
      );
      const twin = others.some(
        (o) => o.min < own.max + TWIN_DISTANCE && o.max > own.min - TWIN_DISTANCE
      );
      const place =
        Math.abs(x0 - name.x) + SLOPE_COST * (own.max - own.min) + (twin ? TWIN_COST : 0);
      for (const gap of GAPS) {
        for (const above of [true, false]) {
          const y0 = above ? own.min - gap - LINE_HEIGHT : own.max + gap;
          if (y0 < bounds.y0 || y0 + LINE_HEIGHT > bounds.y1) continue;
          // Eine fremde Kurve auf derselben Seite trennt den Namen von seiner Kurve.
          const between = others.some((o) =>
            above
              ? o.min < own.min && o.max > own.min - gap - LINE_HEIGHT
              : o.max > own.max && o.min < own.max + gap + LINE_HEIGHT
          );
          const cost = place + GAP_COST * (gap - GAPS[0]) + (between ? BETWEEN_COST : 0);
          candidates.push({ box: { x0, y0, x1, y1: y0 + LINE_HEIGHT }, cost });
        }
      }
    }
    const crossed = (box: Box) => obstacles.filter((other) => overlaps(box, other)).length;
    const best = candidates
      .filter(({ box }) => !texts.some((other) => overlaps(box, other)))
      .map(({ box, cost }) => ({ box, cost: cost + CROSSING_COST * crossed(box) }))
      .sort((a, b) => a.cost - b.cost)[0];
    if (!best) return [];
    texts.push(best.box);
    return [
      { id: name.id, text: name.text, x: best.box.x0, y: best.box.y0 + ASCENT, box: best.box }
    ];
  });
}
