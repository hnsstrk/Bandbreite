/** Vom Zeiger und von den Pfeiltasten zum Wert auf einer Skala. */
import { clamp } from '$lib/utils/handlers';
import type { PlotScale } from './ticks';

export type Snap = (value: number) => number;

/** Vorgabe: drei gültige Ziffern — fein genug zum Ziehen, kurz genug zum Lesen. */
export const snapToDigits: Snap = (value) => Number(value.toPrecision(3));

const bounds = (scale: PlotScale): [number, number] => {
  const domain = scale.domain();
  return [Math.min(...domain), Math.max(...domain)];
};

/** Gerundeter Wert an einer Pixelposition, immer innerhalb der Skala. */
export function valueAt(scale: PlotScale, pixel: number, snap: Snap = snapToDigits): number {
  const range = scale.range();
  const inside = clamp(pixel, Math.min(...range), Math.max(...range));
  return clamp(snap(scale.invert(inside)), ...bounds(scale));
}

/** Ein Tastenschritt als Anteil der Achsenlänge */
const STEP_SHARE = 0.01;
const BIG_STEP_SHARE = 0.1;

/**
 * Neuer Wert nach einem Tastendruck, `null` bei anderen Tasten. Der Schritt wächst,
 * bis sich der gerundete Wert ändert; so bleibt die Marke auch bei grober Rundung
 * nicht hängen.
 */
export function valueAfterKey(
  scale: PlotScale,
  value: number,
  press: { key: string; shiftKey: boolean },
  snap: Snap = snapToDigits
): number | null {
  const [min, max] = bounds(scale);
  if (press.key === 'Home') return min;
  if (press.key === 'End') return max;
  const up = ['ArrowRight', 'ArrowUp', 'PageUp'].includes(press.key);
  const down = ['ArrowLeft', 'ArrowDown', 'PageDown'].includes(press.key);
  if (!up && !down) return null;
  const range = scale.range();
  const big = press.shiftKey || press.key.startsWith('Page');
  const step = (range[range.length - 1] - range[0]) * (big ? BIG_STEP_SHARE : STEP_SHARE);
  // Richtung nach dem Wert, nicht nach dem Pixel: „rechts" heißt größer.
  const rising = scale(max) > scale(min) ? 1 : -1;
  const pixels = Math.abs(step) * rising * (up ? 1 : -1);
  const start = clamp(value, min, max);
  for (let i = 1; i <= 1 / STEP_SHARE; i++) {
    const next = valueAt(scale, scale(start) + pixels * i, snap);
    if (next !== start) return next;
  }
  return start;
}
