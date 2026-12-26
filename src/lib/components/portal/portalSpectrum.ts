/** Daten und Anordnung des Spektrumstreifens auf der Startseite. */
export {
  FULL_DOMAIN as STRIP_DOMAIN,
  IEEE_ROW,
  ITU_ROW,
  bandHeading,
  MICROWAVES,
  REGIONS
} from '$lib/components/spectrum/spectrumData';
export { placeRegionNames } from '$lib/components/spectrum/stripLayout';

export interface Example {
  name: string;
  hz: number;
  /** Eintrag in `data/applications.json`, in dessen Bereich die Marke liegt */
  source?: string;
}

/** Bekannte Funkanwendungen; die Reihenfolge entscheidet, wer bei Enge bleibt. */
export const EXAMPLES: Example[] = [
  { name: 'WLAN', hz: 2.44e9, source: 'wifi-2g' },
  { name: 'UKW-Radio', hz: 100e6, source: 'fm-broadcast' },
  { name: 'DCF77', hz: 77.5e3 },
  { name: 'Kfz-Radar', hz: 77e9, source: 'radar-automotive-77' },
  { name: 'Kurzwelle', hz: 7.7e6, source: 'sw-broadcast' },
  { name: 'U-Boot-Funk', hz: 10e3, source: 'mil-vlf-sub' },
  { name: 'GPS', hz: 1.57542e9, source: 'gps-l1' },
  { name: 'Mittelwelle', hz: 1e6, source: 'mw-broadcast' },
  { name: 'CB-Funk und ISM', hz: 27.12e6, source: 'ism-27m' }
];

export interface PlacedExample extends Example {
  /** Pixelposition der Marke */
  at: number;
  /** Linke Kante des Namens */
  textX: number;
  textWidth: number;
  row: number;
}

const NAME_GAP = 8;
const NEIGHBOUR_GAP = 10;
const MARK_HALF = 4;

/**
 * Setzt jeden Namen rechts oder links neben seine Marke, in die erste Zeile mit
 * Platz. Wer in keine Zeile passt, entfällt.
 */
export function placeExamples(
  examples: readonly Example[],
  position: (hz: number) => number,
  measure: (text: string) => number,
  bounds: readonly [number, number],
  maxRows: number
): PlacedExample[] {
  const rows: [number, number][][] = Array.from({ length: maxRows }, () => []);
  const placed: PlacedExample[] = [];
  for (const example of examples) {
    const at = position(example.hz);
    const textWidth = measure(example.name);
    const sides = [
      { from: at - MARK_HALF, to: at + NAME_GAP + textWidth, textX: at + NAME_GAP },
      { from: at - NAME_GAP - textWidth, to: at + MARK_HALF, textX: at - NAME_GAP - textWidth }
    ].filter(({ from, to }) => from >= bounds[0] && to <= bounds[1]);
    for (let row = 0; row < maxRows; row++) {
      const side = sides.find(({ from, to }) =>
        rows[row].every(([a, b]) => to + NEIGHBOUR_GAP <= a || from >= b + NEIGHBOUR_GAP)
      );
      if (!side) continue;
      rows[row].push([side.from, side.to]);
      placed.push({ ...example, at, textX: side.textX, textWidth, row });
      break;
    }
  }
  return placed;
}

export const spectrumHref = (hz: number): string => `/spektrum/?f=${Number(hz.toPrecision(6))}`;
