/** Balken mit Namen in Spuren: Frequenzdienste, Zeiträume, Belegungen. */
import { measureText } from './measureText.svelte';
import type { PlotScale } from './ticks';

export interface LaneItem {
  id: string;
  name: string;
  /** Bereich in Einheiten der Skala */
  from: number;
  to: number;
  /** Zusatz im Browser-Tooltip */
  detail?: string;
}

export interface LaneBar {
  item: LaneItem;
  lane: number;
  x0: number;
  x1: number;
  /** Linker Rand des Namens; fehlt, wenn der Name keinen Platz hat */
  labelX?: number;
  /** Name steht im Balken statt daneben */
  inside: boolean;
}

export interface LaneLayout {
  bars: LaneBar[];
  /** Gesamthöhe in px — für die Höhe des Rahmens */
  height: number;
  /** Balken ohne Namen */
  unlabelled: LaneItem[];
  /** Balken, für die keine Spur frei war */
  dropped: LaneItem[];
}

export const LANE_HEIGHT = 20;
const MIN_BAR = 4;
const GAP = 8;
const INNER_PADDING = 6;
const LABEL_GAP = 5;

/** Verteilt Balken auf Spuren: breite zuerst, Name im Balken, sonst rechts oder links daneben. */
export function laneLayout(items: readonly LaneItem[], scale: PlotScale, maxLanes = 5): LaneLayout {
  const range = scale.range();
  const [left, right] = [Math.min(...range), Math.max(...range)];
  const domain = scale.domain();
  const [min, max] = [Math.min(...domain), Math.max(...domain)];
  const lanes: [number, number][][] = [];
  const bars: LaneBar[] = [];
  const unlabelled: LaneItem[] = [];
  const dropped: LaneItem[] = [];

  const take = (lane: number, from: number, to: number): boolean => {
    lanes[lane] ??= [];
    if (lanes[lane].some(([a, b]) => from < b + GAP && to > a - GAP)) return false;
    lanes[lane].push([from, to]);
    return true;
  };

  const visible = items
    .filter((item) => item.to > min && item.from < max)
    .map((item) => {
      const x0 = scale(Math.max(item.from, min));
      return { item, x0, x1: Math.max(x0 + MIN_BAR, scale(Math.min(item.to, max))) };
    })
    .sort((a, b) => b.x1 - b.x0 - (a.x1 - a.x0) || a.x0 - b.x0);

  for (const { item, x0, x1 } of visible) {
    const width = measureText(item.name, 12, 600);
    const inside = x1 - x0 >= width + 2 * INNER_PADDING;
    const options: [number, number, number | undefined][] = inside
      ? [[x0, x1, x0 + INNER_PADDING]]
      : [
          [x0, x1 + LABEL_GAP + width, x1 + LABEL_GAP],
          [x0 - LABEL_GAP - width, x1, x0 - LABEL_GAP - width]
        ];
    const fitting = options.filter(([from, to]) => from >= left - 1 && to <= right + 1);
    // Erst mit Namen in allen Spuren suchen, dann ohne.
    let found = false;
    for (const candidates of [fitting, [[x0, x1, undefined]] as typeof options]) {
      for (let lane = 0; lane < maxLanes && !found; lane++) {
        for (const [from, to, labelX] of candidates) {
          if (!take(lane, from, to)) continue;
          bars.push({ item, lane, x0, x1, labelX, inside: inside && labelX !== undefined });
          if (labelX === undefined) unlabelled.push(item);
          found = true;
          break;
        }
      }
      if (found) break;
    }
    if (!found) dropped.push(item);
  }
  const used = bars.reduce((most, bar) => Math.max(most, bar.lane + 1), 0);
  return { bars, height: used * LANE_HEIGHT, unlabelled, dropped };
}
