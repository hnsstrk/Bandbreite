/** Maße des Übersichtsstreifens und Platz für Namen, die nicht in ihre Zelle passen. */

export interface StripLayout {
  /** Lage der Wellenlängenachse, zugleich Oberkante der Strahlungsarten */
  top: number;
  regionHeight: number;
  /** Oberkante der IEEE-Reihe; eng: Namen der Strahlungsarten */
  bandY: number;
  bandHeight: number;
  /** Lage der Frequenzachse */
  axisY: number;
  /** Unterkante der Achsenwerte */
  bottom: number;
}

/** Platz über dem Streifen für die Wellenlängen */
export const STRIP_HEAD = 28;
/** Fuge zwischen den Reihen */
export const ROW_GAP = 2;
const AXIS_SPACE = 27;

export function stripLayout(compact: boolean, top = STRIP_HEAD): StripLayout {
  const regionHeight = compact ? 40 : 46;
  const bandHeight = compact ? 17 : 22;
  const bandY = top + regionHeight + ROW_GAP;
  const axisY = bandY + bandHeight + ROW_GAP;
  return { top, regionHeight, bandY, bandHeight, axisY, bottom: axisY + AXIS_SPACE };
}

const NEIGHBOUR_GAP = 10;
const LINE_GAP = 4;

/**
 * Mittig unter ihrem Bereich stehende Namen, der Reihe nach, solange Platz ist.
 * `lines` sind senkrechte Linien in px, die kein Name berühren darf.
 */
export function placeRegionNames(
  names: readonly { name: string; at: number }[],
  measure: (text: string) => number,
  bounds: readonly [number, number],
  lines: readonly number[] = []
): { name: string; x: number }[] {
  const placed: { name: string; x: number; to: number }[] = [];
  for (const { name, at } of names) {
    const size = measure(name);
    const x = Math.max(bounds[0], Math.min(at - size / 2, bounds[1] - size));
    const clear =
      placed.every(
        (other) => x + size + NEIGHBOUR_GAP <= other.x || x >= other.to + NEIGHBOUR_GAP
      ) && lines.every((line) => line < x - LINE_GAP || line > x + size + LINE_GAP);
    if (clear) placed.push({ name, x, to: x + size });
  }
  return placed.map(({ name, x }) => ({ name, x }));
}
