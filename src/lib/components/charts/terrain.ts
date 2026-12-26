/**
 * Geometrie des Geländeschnitts: die Erde als Parabel mit dem k-fachen Radius,
 * Höhen und Krümmung in Metern. In dieser Darstellung bleibt der Funkstrahl gerade.
 *
 * Quelle: ITU-R P.834-9 (effektiver Erdradius), ITU-R P.530-18 (Geländeschnitt).
 */
import type { Box } from '$lib/components/plot/labels';
import { EARTH_RADIUS_KM, REFRACTION_FACTOR_K } from '$lib/data/propagation';
import { safeDivide } from '$lib/utils/handlers';

const effectiveRadiusM = (k: number) => k * EARTH_RADIUS_KM * 1000;

/** Erdbuckel über der Verbindungslinie der beiden Fußpunkte: d₁·d₂ / (2·k·R). */
export function earthBulgeM(d1M: number, d2M: number, k: number = REFRACTION_FACTOR_K): number {
  return safeDivide(d1M * d2M, 2 * effectiveRadiusM(k), 0);
}

/** Erdoberfläche unter der Tangente, gemessen vom Berührpunkt: d² / (2·k·R). */
export function earthDropM(distanceM: number, k: number = REFRACTION_FACTOR_K): number {
  return earthBulgeM(distanceM, distanceM, k);
}

/** Überhöhung: So viel länger ist ein Meter Höhe gezeichnet als ein Meter Strecke. */
export function exaggeration(x: (value: number) => number, y: (value: number) => number): number {
  return safeDivide(Math.abs(y(1) - y(0)), Math.abs(x(1) - x(0)), 1);
}

/** Höhe einer Namenszeile und Lage der Grundlinie darin, in px */
const NAME_HEIGHT = 16;
export const NAME_BASELINE = 12;
/** Kürzeste Führungslinie, Zeilenraster und Abstand zu anderem, in px */
const LEADER_MIN = 10;
const ROW_STEP = 4;
const CLEARANCE = 4;
/** So viele Lagen je Zeile, vom rechten bis zum linken Ende des Namens am Punkt */
const SHIFTS = 8;
/** Abstand des Namens, der neben seiner Führungslinie steht, in px */
const BESIDE = 5;
/** Seitlicher Versatz stört weniger als eine längere Führungslinie. */
const SHIFT_COST = 0.3;

/** Punkt an der Erdoberfläche, dessen Name im Boden stehen soll; alles in px */
export interface GroundAnchor {
  x: number;
  y: number;
  /** Breite des Namens */
  width: number;
}

interface GroundScene {
  /** Lage der Erdoberfläche an einer Stelle */
  surfaceY: (px: number) => number;
  left: number;
  right: number;
  bottom: number;
  obstacles: readonly Box[];
}

const overlaps = (a: Box, b: Box) =>
  a.x0 < b.x1 + CLEARANCE &&
  b.x0 < a.x1 + CLEARANCE &&
  a.y0 < b.y1 + CLEARANCE &&
  b.y0 < a.y1 + CLEARANCE;

/** Führungslinie: senkrecht vom Punkt zum oberen Rand des Namens, oder neben ihm bis zur Schrift */
export const leaderOf = ({ x, y }: { x: number; y: number }, name: Box): Box => ({
  x0: x,
  x1: x,
  y0: y,
  y1: x < name.x0 || x > name.x1 ? name.y0 + NAME_BASELINE : name.y0
});

/** Alle Lagen, in denen Name und Führungslinie im Boden frei stehen; die beste zuerst. */
function groundPositions(anchor: GroundAnchor, scene: GroundScene): { box: Box; cost: number }[] {
  const found: { box: Box; cost: number }[] = [];
  const { x, width } = anchor;
  const starts = Array.from({ length: SHIFTS + 1 }, (_, i) => x - (width * i) / SHIFTS);
  // Steht ein Mast dicht am Punkt, passt der Name nur neben die Führungslinie.
  starts.push(x + BESIDE, x - width - BESIDE);
  for (let y0 = anchor.y + LEADER_MIN; y0 + NAME_HEIGHT <= scene.bottom; y0 += ROW_STEP) {
    for (const x0 of starts) {
      const box = { x0, x1: x0 + anchor.width, y0, y1: y0 + NAME_HEIGHT };
      // Die Oberfläche fällt zu beiden Seiten ab: Es genügt, die Ecken zu prüfen.
      const inGround = Math.max(scene.surfaceY(box.x0), scene.surfaceY(box.x1)) + CLEARANCE <= y0;
      if (!inGround || box.x0 < scene.left || box.x1 > scene.right) continue;
      const leader = leaderOf(anchor, box);
      const free = scene.obstacles.every(
        (other) => !overlaps(box, other) && !crosses(leader, other)
      );
      if (free)
        found.push({
          box,
          cost: y0 - anchor.y + SHIFT_COST * Math.abs(x0 + anchor.width / 2 - anchor.x)
        });
    }
  }
  return found.sort((a, b) => a.cost - b.cost);
}

/** Führungslinien dürfen dicht neben einem Mast laufen, aber nicht durch einen Namen. */
const crosses = (leader: Box, box: Box) =>
  leader.x0 > box.x0 && leader.x0 < box.x1 && leader.y0 < box.y1 && box.y0 < leader.y1;

/**
 * Setzt einen oder zwei Namen unter die Erdoberfläche: ganz im Boden, ohne
 * Berührung miteinander, mit Hindernissen oder mit einer Führungslinie.
 * Findet sich für beide zusammen kein Platz, bleibt nur einer, möglichst der erste.
 */
export function placeGroundNames(
  anchors: readonly GroundAnchor[],
  scene: GroundScene
): (Box | null)[] {
  const [first, second] = anchors;
  if (!first) return [];
  const own = groundPositions(first, scene);
  if (!second) return [own[0]?.box ?? null];
  const other = groundPositions(second, scene);

  let best: { cost: number; boxes: [Box, Box] } | null = null;
  for (const a of own) {
    for (const b of other) {
      if (best && a.cost + b.cost >= best.cost) break;
      const clash =
        overlaps(a.box, b.box) ||
        overlaps(leaderOf(first, a.box), b.box) ||
        overlaps(leaderOf(second, b.box), a.box);
      if (!clash) best = { cost: a.cost + b.cost, boxes: [a.box, b.box] };
    }
  }
  if (best) return best.boxes;
  return own[0] ? [own[0].box, null] : [null, other[0]?.box ?? null];
}
