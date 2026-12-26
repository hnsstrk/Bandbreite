/**
 * Logik des FMCW-Widgets: Sende- und Empfangsrampe, Beat-Frequenz und
 * Entfernungsauflösung ΔR = c/(2·B).
 *
 * Alle Formeln stammen aus `$lib/utils/radar`; hier wird nur kombiniert und
 * für die Zeichnung normiert. Die Zusammenhänge folgen aus zwei um die Laufzeit
 * versetzten Geraden gleicher Steigung; die Tests rechnen sie nach.
 *
 * Quelle der Bänder: ETSI EN 301 091-1 V2.1.1, Kap. 1 (76 bis 77 GHz) und
 * ETSI EN 302 264 V2.1.1, Kap. 1 (77 bis 81 GHz).
 */
import { speedOfLight } from '$lib/stores/speedOfLight.svelte';
import {
  calculateBandwidthRangeResolution,
  calculateBeatFrequency,
  calculateRoundTripTime
} from '$lib/utils/radar';
import { safeDivide } from '$lib/utils/handlers';

/** Reglerbereiche des Widgets (Automotive-Radar als Anschauungsfall). */
export const FMCW_LIMITS = {
  bandwidthHz: { min: 100e6, max: 4e9, default: 1e9 },
  rampDurationS: { min: 10e-6, max: 200e-6, default: 50e-6 },
  rangeM: { min: 5, max: 300, default: 100 }
} as const;

/**
 * Frequenzband der Darstellung: 77 bis 81 GHz (ETSI EN 302 264, Kfz-Radar kurzer
 * Reichweite). Nur hier passt ein Hub bis 4 GHz hinein; das Band 76 bis 77 GHz
 * (ETSI EN 301 091-1) ist 1 GHz breit.
 */
export const FMCW_BAND_HZ = { min: 77e9, max: 81e9 } as const;

/** Mittenfrequenz der Darstellung: Mitte des Bandes, 79 GHz. */
export const FMCW_CENTER_FREQUENCY_HZ = (FMCW_BAND_HZ.min + FMCW_BAND_HZ.max) / 2;

export interface FmcwResult {
  /** Laufzeit hin und zurück τ = 2R/c in s */
  delayS: number;
  /** Rampensteilheit S = B/T in Hz/s */
  slopeHzPerS: number;
  /** Beat-Frequenz f_b = S·τ in Hz */
  beatHz: number;
  /** Entfernungsauflösung ΔR = c/(2·B) in m */
  rangeResolutionM: number;
  /** Anteil der Rampendauer, den die Laufzeit einnimmt (0 … 1) */
  delayFraction: number;
  /**
   * true, wenn die Laufzeit einen nennenswerten Teil der Rampe belegt und die
   * einfache Auswertung damit an ihre Grenze kommt.
   */
  delayCritical: boolean;
}

/** Ab diesem Anteil der Rampendauer gilt die Laufzeit als kritisch lang. */
export const FMCW_DELAY_WARN_FRACTION = 0.1;

export function computeFmcw(
  rangeM: number,
  bandwidthHz: number,
  rampDurationS: number,
  c: number = speedOfLight.value
): FmcwResult {
  const delayS = calculateRoundTripTime(rangeM, c);
  const slopeHzPerS = safeDivide(bandwidthHz, rampDurationS, 0);
  const delayFraction = Math.min(1, safeDivide(delayS, rampDurationS, 0));
  return {
    delayS,
    slopeHzPerS,
    beatHz: calculateBeatFrequency(rangeM, bandwidthHz, rampDurationS, c),
    rangeResolutionM: calculateBandwidthRangeResolution(bandwidthHz, c),
    delayFraction,
    delayCritical: delayFraction >= FMCW_DELAY_WARN_FRACTION
  };
}

export interface InstantaneousBeat {
  /** Betrag der Frequenzdifferenz zwischen Sendesignal und Echo in Hz */
  hz: number;
  /** false am Rampenanfang, solange das Echo noch zur vorigen Rampe gehört */
  usable: boolean;
}

/**
 * Frequenzdifferenz zu einem Zeitpunkt innerhalb einer Rampe.
 *
 * Sägezahn: Das Sendesignal steht bei B·x, das Echo bei B·(x − d), mit x als
 * Anteil der Rampendauer und d als Anteil der Laufzeit. Für x < d stammt das
 * Echo noch von der vorigen Rampe und steht bei B·(x − d + 1). Die Differenz ist
 * dort B·(1 − d) statt B·d und taugt nicht zur Entfernungsmessung.
 *
 * @param rampFraction Zeit seit Rampenbeginn in Rampendauern (0 … 1)
 * @param delayFraction Laufzeit in Rampendauern (0 … 1)
 * @param bandwidthHz Hub B in Hz
 */
export function instantaneousBeat(
  rampFraction: number,
  delayFraction: number,
  bandwidthHz: number
): InstantaneousBeat {
  const usable = rampFraction >= delayFraction;
  return { hz: bandwidthHz * (usable ? delayFraction : 1 - delayFraction), usable };
}

/**
 * Entfernung, die zu einer gemessenen Beat-Frequenz gehört:
 *   R = f_b · c · T / (2·B)  — die Umkehrung von `calculateBeatFrequency`.
 */
export function rangeFromBeatFrequency(
  beatHz: number,
  bandwidthHz: number,
  rampDurationS: number,
  c: number = speedOfLight.value
): number {
  if (beatHz <= 0 || bandwidthHz <= 0 || rampDurationS <= 0) return 0;
  return safeDivide(beatHz * c * rampDurationS, 2 * bandwidthHz, 0);
}

/**
 * Wie viele auflösbare Entfernungszellen liegen zwischen 0 und `rangeM`?
 * Anschauliche Größe für die Wirkung der Bandbreite.
 */
export function resolutionCells(rangeM: number, rangeResolutionM: number): number {
  if (rangeM <= 0 || rangeResolutionM <= 0) return 0;
  return Math.floor(safeDivide(rangeM, rangeResolutionM, 0));
}
