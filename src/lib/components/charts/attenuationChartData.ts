/**
 * Bereiche, Kurven und Punkte des Dämpfungsdiagramms ({@link AttenuationPlot}).
 * Gerechnet wird in `$lib/utils/atmosphericAttenuation`.
 */
import { REST, SERIES } from '$lib/components/plot';
import {
  generateExtendedAttenuationCurve,
  type ExtendedCurveDataPoint
} from '$lib/utils/atmosphericAttenuation';
import type { AllConditions } from '$lib/stores/atmosphericParameters.svelte';

/** Frequenzbereich in GHz */
export const MIN_FREQ = 1;
export const MAX_FREQ = 350;
/** Wertebereich in dB/km */
export const MIN_ATTENUATION = 0.001;
export const MAX_ATTENUATION = 100;
/** Stützstellen: dicht genug für die schmale Linie bei 118,75 GHz */
const CURVE_RESOLUTION = 900;

export type AttenuationSeriesId =
  'oxygen' | 'waterVapor' | 'rain' | 'fog' | 'snow' | 'total' | 'totalAll';

/** Beschreibung einer Kurve; Zeichenreihenfolge von unten nach oben. */
export interface AttenuationSeries {
  id: AttenuationSeriesId;
  label: string;
  /** Bei dieser Frequenz soll der Name an der Kurve beginnen; bei Enge rückt er weiter. */
  nameAtGHz: number;
  color: string;
  /** Nur zeichnen, wenn Niederschlag eingestellt ist */
  precipitation?: boolean;
  value: (point: ExtendedCurveDataPoint) => number;
}

export const ATTENUATION_SERIES: AttenuationSeries[] = [
  { id: 'oxygen', label: 'Sauerstoff', nameAtGHz: 160, color: SERIES[1], value: (d) => d.oxygen },
  {
    id: 'waterVapor',
    label: 'Wasserdampf',
    nameAtGHz: 9,
    color: SERIES[2],
    value: (d) => d.waterVapor
  },
  {
    id: 'rain',
    label: 'Regen',
    nameAtGHz: 7,
    color: REST,
    precipitation: true,
    value: (d) => d.rain ?? 0
  },
  {
    id: 'fog',
    label: 'Nebel',
    nameAtGHz: 28,
    color: REST,
    precipitation: true,
    value: (d) => d.fog ?? 0
  },
  {
    id: 'snow',
    label: 'Schnee',
    nameAtGHz: 22,
    color: REST,
    precipitation: true,
    value: (d) => d.snow ?? 0
  },
  {
    id: 'total',
    label: 'Gase zusammen',
    nameAtGHz: 2,
    color: SERIES[0],
    value: (d) => d.total
  },
  {
    id: 'totalAll',
    label: 'alles zusammen',
    nameAtGHz: 2,
    color: SERIES[0],
    precipitation: true,
    value: (d) => d.totalAll
  }
];

/**
 * Sichtbare Kurven: Regen, Nebel und Schnee nur, wenn sie eingestellt sind.
 * Mit Niederschlag ersetzt die Gesamtsumme die Summe der Gase.
 */
export function visibleSeries(conditions: AllConditions): AttenuationSeries[] {
  const amount = {
    rain: conditions.rainRateMmH,
    fog: conditions.fogDensityGM3,
    snow: conditions.snowRateMmH
  };
  const wet = Object.values(amount).some((value) => value > 0);
  return ATTENUATION_SERIES.filter(({ id }) => {
    if (id === 'rain' || id === 'fog' || id === 'snow') return amount[id] > 0;
    if (id === 'total') return !wet;
    if (id === 'totalAll') return wet;
    return true;
  });
}

/**
 * Punkte der sichtbaren Kurven in Hz und dB/km. Werte unter der Achse werden
 * ausgelassen: Die Kurve endet am unteren Rand, statt ihm zu folgen.
 */
export function attenuationLines(conditions: AllConditions) {
  const curve = generateExtendedAttenuationCurve(conditions, MIN_FREQ, MAX_FREQ, CURVE_RESOLUTION);
  return visibleSeries(conditions).map(({ id, color, value }) => ({
    id,
    color,
    points: curve.map((point) => {
      const dbPerKm = value(point);
      return { x: point.frequencyGHz * 1e9, y: dbPerKm >= MIN_ATTENUATION ? dbPerKm : NaN };
    })
  }));
}
