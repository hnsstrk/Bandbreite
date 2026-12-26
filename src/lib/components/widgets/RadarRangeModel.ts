/**
 * Rechenmodell des Widgets „Radargleichung interaktiv".
 *
 * Gerechnet wird ausschließlich mit den Funktionen aus `$lib/utils/radar`
 * (Radargleichung nach MIT Lincoln Laboratory, „The Radar Equation“, Folie 10);
 * hier wird nur die Wirkung der vierten Wurzel als Kennzahl aufbereitet.
 */
import { frequencyToWavelength } from '$lib/utils/calculations';
import {
  calculateRadarMaxRange,
  calculateRadarReceivedPowerDbm,
  type RadarParameters
} from '$lib/utils/radar';

/**
 * Reglerbereiche; Voreinstellung ist ein Flugsicherungs-Rundsuchradar. Der
 * Radarquerschnitt reicht vom Insekt bis zum großen Schiff.
 */
export const RADAR_RANGE_LIMITS = {
  txPowerW: { min: 1e3, max: 5e6, default: 1e6 },
  antennaGainDbi: { min: 20, max: 45, default: 33 },
  rcsM2: { min: 1e-5, max: 1e4, default: 1 },
  minPowerDbm: { min: -130, max: -80, default: -110 }
} as const;

/**
 * Sendefrequenz der Darstellung: 2,8 GHz (S-Band nach IEEE Std 521), das
 * klassische Band des Rundsuchradars der Flugsicherung.
 */
export const RADAR_RANGE_FREQUENCY_HZ = 2.8e9;

/**
 * Systemverluste L in dB. Annahme; das Flughafenradar im Beispiel des MIT Lincoln
 * Laboratory hat 8 dB („The Radar Equation“, Folie 29).
 */
export const RADAR_RANGE_LOSS_DB = 6;

/** Exponent der Reichweite in der Radargleichung: R ∝ (…)^(1/4). */
export const RADAR_RANGE_EXPONENT = 0.25;

/** Faktor der Sendeleistung für doppelte Reichweite: 2⁴ = 16. */
export const RADAR_RANGE_DOUBLING_FACTOR = 16;

export interface RadarRangeInput {
  txPowerW: number;
  antennaGainDbi: number;
  rcsM2: number;
  minPowerDbm: number;
  frequencyHz?: number;
  systemLossDb?: number;
}

export interface RadarRangeResult {
  wavelengthM: number;
  /** Maximale Reichweite R_max in m */
  rangeM: number;
  /** Sendeleistung für die doppelte Reichweite in W (16-fach) */
  powerForDoubleRangeW: number;
  /** Empfangsleistung bei R_max in dBm — muss P_min entsprechen */
  receivedAtMaxDbm: number;
  /** Empfangsleistung auf halber Strecke in dBm (12 dB mehr) */
  receivedAtHalfDbm: number;
}

/** Radarparameter für `$lib/utils/radar` aus den Reglerwerten. */
export function radarParameters(input: RadarRangeInput): RadarParameters {
  return {
    txPowerW: input.txPowerW,
    antennaGainDbi: input.antennaGainDbi,
    wavelengthM: frequencyToWavelength(input.frequencyHz ?? RADAR_RANGE_FREQUENCY_HZ),
    rcsM2: input.rcsM2,
    systemLossDb: input.systemLossDb ?? RADAR_RANGE_LOSS_DB
  };
}

/** Reichweite, Kennzahlen und Probe der Leistungsbilanz. */
export function computeRadarRange(input: RadarRangeInput): RadarRangeResult {
  const params = radarParameters(input);
  const rangeM = calculateRadarMaxRange(params, input.minPowerDbm);
  return {
    wavelengthM: params.wavelengthM,
    rangeM,
    powerForDoubleRangeW: input.txPowerW * RADAR_RANGE_DOUBLING_FACTOR,
    receivedAtMaxDbm: calculateRadarReceivedPowerDbm(params, rangeM),
    receivedAtHalfDbm: calculateRadarReceivedPowerDbm(params, rangeM / 2)
  };
}
