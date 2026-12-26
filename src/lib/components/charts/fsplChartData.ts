/**
 * Konstanten und Kurvenberechnung für {@link FSPLChart}.
 *
 * Muster wie bei `attenuationChartData.ts`: Daten und Mathematik liegen hier,
 * die Komponente zeichnet nur noch.
 */

import { calculateFSPL } from '$lib/utils/calculations';
import { orderedColors } from '$lib/components/plot/colors';
import { shortFrequency } from '$lib/components/plot/format';
import { CHART_DISTANCE_RANGES, CHART_FSPL_RANGES } from '$lib/data/spectrum';
import { FSPL_CHART_FREQUENCIES } from '$lib/data/presets';

/** Distanzbereich der X-Achse (logarithmisch) */
export const MIN_DISTANCE_M = CHART_DISTANCE_RANGES.fspl.minM;
export const MAX_DISTANCE_M = CHART_DISTANCE_RANGES.fspl.maxM;

/** Dämpfungsbereich der Y-Achse */
export const MIN_FSPL_DB = CHART_FSPL_RANGES.standard.minDb;
export const MAX_FSPL_DB = CHART_FSPL_RANGES.standard.maxDb;

/** Stützstellen je Kurve */
export const CURVE_POINTS = 200;

/** Ein Punkt einer FSPL-Kurve */
export interface FsplPoint {
  distance: number;
  fspl: number;
}

/** Eine Vergleichskurve: Frequenz, Beschriftung und Farbe. */
export interface FsplSeries {
  hz: number;
  label: string;
  color: string;
}

const colors = orderedColors(FSPL_CHART_FREQUENCIES.length);

/** Vergleichsfrequenzen, aufsteigend geordnet: je höher, desto dunkler das Blau. */
export const FSPL_SERIES: FsplSeries[] = FSPL_CHART_FREQUENCIES.map((freq, index) => ({
  hz: freq.hz,
  label: shortFrequency(freq.hz),
  color: colors[index]
}));

/** Ab dieser relativen Abweichung gilt eine Frequenz nicht mehr als Preset. */
export const PRESET_MATCH_TOLERANCE = 0.05;

/**
 * Erzeugt die Stützpunkte einer FSPL-Kurve über der Distanz.
 * Punkte außerhalb des Achsenbereichs werden weggelassen.
 */
export function generateFsplCurve(frequencyHz: number): FsplPoint[] {
  const points: FsplPoint[] = [];
  if (!Number.isFinite(frequencyHz) || frequencyHz <= 0) return points;

  const logMin = Math.log10(MIN_DISTANCE_M);
  const logMax = Math.log10(MAX_DISTANCE_M);

  for (let i = 0; i <= CURVE_POINTS; i++) {
    const distance = Math.pow(10, logMin + (logMax - logMin) * (i / CURVE_POINTS));
    const fspl = calculateFSPL(distance, frequencyHz);
    if (fspl >= MIN_FSPL_DB && fspl <= MAX_FSPL_DB) {
      points.push({ distance, fspl });
    }
  }
  return points;
}
