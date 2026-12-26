/** Lage der Balken im Diagramm der Funkanwendungen. Ohne DOM. */
import type { Box } from '$lib/components/plot/labels';
import type { PlotScale } from '$lib/components/plot/ticks';
import type { Entry } from './applicationModel';

export const BAR_HEIGHT = 8;
/** Schmalster Balken: Er bleibt auch bei 1 MHz Breite sichtbar und treffbar. */
const MIN_BAR = 8;
/** Heller Rand, der übereinanderliegende Balken trennt */
export const HALO = 1;
/** So nah muss der Zeiger einem Balken kommen */
const HIT_DISTANCE = 12;
/** Um so viel darf ein Balken weiter weg sein als der nächste und zählt noch zum selben Stapel */
const STACK_SLACK = 2;

export interface PlacedBar {
  entry: Entry;
  x0: number;
  x1: number;
  /** Mitte des Balkens, genau auf seinem Wert */
  y: number;
}

/** Waagerechte Ausdehnung im Bild, mindestens `MIN_BAR` breit */
export function barSpan({ from, to }: Entry, x: PlotScale): [number, number] {
  const [min, max] = x.domain();
  const x0 = x(Math.max(from, min));
  const x1 = x(Math.min(to, max));
  if (x1 - x0 >= MIN_BAR) return [x0, x1];
  const middle = (x0 + x1) / 2;
  return [middle - MIN_BAR / 2, middle + MIN_BAR / 2];
}

/**
 * Balken von unten nach oben: breite zuerst, schmale liegen darauf. `level` hebt Wichtiges
 * bei gleicher Breite nach oben; `isTop` legt einen Balken über alle anderen.
 */
export function placeBars(
  entries: readonly Entry[],
  x: PlotScale,
  y: PlotScale,
  level: (entry: Entry) => number = () => 0,
  isTop: (entry: Entry) => boolean = () => false
): PlacedBar[] {
  return entries
    .map((entry) => {
      const [x0, x1] = barSpan(entry, x);
      return { entry, x0, x1, y: y(entry.typical!.watt) };
    })
    .sort(
      (a, b) =>
        Number(isTop(a.entry)) - Number(isTop(b.entry)) ||
        Math.round(b.x1 - b.x0) - Math.round(a.x1 - a.x0) ||
        level(a.entry) - level(b.entry)
    );
}

/** Balken, von denen unter den darüberliegenden nichts mehr zu sehen ist */
export function coveredBars(bars: readonly PlacedBar[]): Entry[] {
  const half = BAR_HEIGHT / 2;
  const isHidden = (px: number, py: number, above: readonly PlacedBar[]) =>
    above.some(
      ({ x0, x1, y }) =>
        px >= x0 - HALO && px <= x1 + HALO && py >= y - half - HALO && py <= y + half + HALO
    );
  return bars
    .filter(({ x0, x1, y }, i) => {
      const above = bars.slice(i + 1);
      // Ein Raster von 1 px über den ganzen Balken
      for (let px = x0 + 0.5; px < x1; px++) {
        for (let py = y - half + 0.5; py < y + half; py++) {
          if (!isHidden(px, py, above)) return false;
        }
      }
      return true;
    })
    .map(({ entry }) => entry);
}

export interface Target extends Box {
  id: string;
}

/** Balken und Namen am Zeiger: der nächste zuerst, dann was mit ihm am selben Fleck liegt */
export function targetsAt(point: { x: number; y: number }, targets: readonly Target[]): string[] {
  const near = targets
    .map(({ id, x0, x1, y0, y1 }) => {
      const dx = Math.max(x0 - point.x, 0, point.x - x1);
      const dy = Math.max(y0 - point.y, 0, point.y - y1);
      return { id, distance: Math.hypot(dx, dy) };
    })
    .filter(({ distance }) => distance < HIT_DISTANCE)
    .sort((a, b) => a.distance - b.distance);
  return [
    ...new Set(
      near.filter(({ distance }) => distance <= near[0].distance + STACK_SLACK).map(({ id }) => id)
    )
  ];
}
