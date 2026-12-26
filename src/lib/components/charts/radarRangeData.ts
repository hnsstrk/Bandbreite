/**
 * Daten des Radar-Reichweiten-Diagramms: Achsenbereich und Steigungsdreieck.
 * Die Reichweite selbst liefert der Aufrufer aus `utils/radar`.
 */

/** Reichweite in m für Sendeleistung (W) und Radarquerschnitt (m²) */
export type RangeAt = (txPowerW: number, rcsM2: number) => number;

/** Vergleichsgeraden: Verkehrsflugzeug, Mensch, Vogel */
export const COMPARISON_RCS_M2 = [100, 1, 0.01] as const;

/** 16-fache Leistung verdoppelt die Reichweite: 2⁴. */
export const DOUBLING_POWER_FACTOR = 16;

/** Üblicher Abstand des Dreiecks vom Arbeitspunkt als Leistungsfaktor */
export const TRIANGLE_OFFSET = 2.5;

/** Runde Grenzen (1, 2, 5 · 10ⁿ) um alle Geraden. */
export function rangeDomain(
  rangeAt: RangeAt,
  [minPowerW, maxPowerW]: readonly [number, number],
  rcsValues: readonly number[]
): [number, number] {
  const low = Math.min(...rcsValues.map((rcs) => rangeAt(minPowerW, rcs)));
  const high = Math.max(...rcsValues.map((rcs) => rangeAt(maxPowerW, rcs)));
  if (!(low > 0) || !(high > low)) return [1, 10];
  return [roundOut(low, 'down'), roundOut(high, 'up')];
}

function roundOut(value: number, direction: 'down' | 'up'): number {
  const decade = 10 ** Math.floor(Math.log10(value));
  const steps = [1, 2, 5, 10].map((step) => step * decade);
  return direction === 'down'
    ? (steps.filter((step) => step <= value).pop() ?? decade)
    : (steps.find((step) => step >= value) ?? 10 * decade);
}

/**
 * Leistungen am Anfang und Ende des Dreiecks „×16 Leistung, ×2 Reichweite".
 * Es liegt links vom Arbeitspunkt; reicht der Platz dort nicht, rechts davon.
 * `null`, wenn es auf keiner Seite passt.
 */
export function slopeTriangle(
  txPowerW: number,
  [minPowerW, maxPowerW]: readonly [number, number],
  offset = TRIANGLE_OFFSET
): [number, number] | null {
  const left = txPowerW / offset / DOUBLING_POWER_FACTOR;
  if (left >= minPowerW) return [left, left * DOUBLING_POWER_FACTOR];
  const right = txPowerW * offset;
  return right * DOUBLING_POWER_FACTOR <= maxPowerW ? [right, right * DOUBLING_POWER_FACTOR] : null;
}
