/**
 * Logik des Kanalkapazitäts-Rechners (Shannon-Hartley).
 *
 * Bereiche, Vorgaben, URL-Parameter und die Kennlinie der Shannon-Grenze, alles
 * ohne DOM und testbar.
 */

import {
  MODULATION_SCHEMES,
  PRACTICAL_THROUGHPUT,
  type ModulationScheme
} from '$lib/data/constants';
import { calculateSpectralEfficiency } from '$lib/utils/calculations';
import { safeDivide, safeLog } from '$lib/utils/handlers';
import type { ParamSpecs } from '$lib/utils/urlState.svelte';

/** Bandbreite: 0,1 MHz bis 1000 MHz, logarithmisch. */
export const BANDWIDTH_MIN_HZ = 1e5;
export const BANDWIDTH_MAX_HZ = 1e9;

/** Störabstand in dB. */
export const SNR_MIN_DB = -10;
export const SNR_MAX_DB = 50;

/** Höchster Wert der Effizienzachse: Die Kurve endet bei 50 dB und 16,6 bit/s/Hz. */
export const CHART_EFFICIENCY_MAX = 18;

/** Schrittweite der Kennlinie in dB */
export const CURVE_STEP_DB = 0.5;

export const CAPACITY_PARAMS = {
  b: { default: 20e6, min: BANDWIDTH_MIN_HZ, max: BANDWIDTH_MAX_HZ },
  snr: { default: 20, min: SNR_MIN_DB, max: SNR_MAX_DB }
} satisfies ParamSpecs;

/** Bandbreiten-Einheiten für das Zahlenfeld. */
export const BANDWIDTH_UNIT_OPTIONS = [
  { id: 'kHz', symbol: 'kHz', factor: 1e3 },
  { id: 'MHz', symbol: 'MHz', factor: 1e6 },
  { id: 'GHz', symbol: 'GHz', factor: 1e9 }
];

/** Typische Kanalbandbreiten als Chips (Werte in Hertz). */
export const BANDWIDTH_PRESETS = [
  { id: 'wlan20', label: 'WLAN 20 MHz', value: 20e6, hint: '802.11n/ac' },
  { id: 'wlan40', label: 'WLAN 40 MHz', value: 40e6, hint: '802.11n/ac' },
  { id: 'wlan80', label: 'WLAN 80 MHz', value: 80e6, hint: '802.11ac' },
  { id: 'wlan160', label: 'WLAN 160 MHz', value: 160e6, hint: '802.11ax' },
  { id: 'lte10', label: 'LTE 10 MHz', value: 10e6, hint: 'LTE-Träger' },
  { id: 'nr100', label: '5G 100 MHz', value: 100e6, hint: 'NR n78' }
];

/**
 * Praktische Datenrate: R_b = B/(1+α) · bit/Symbol · η
 * (Symbolrate = B/(1+α) mit Roll-off α, Protokolleffizienz η).
 */
export function practicalDataRate(bandwidthHz: number, scheme: ModulationScheme): number {
  if (bandwidthHz <= 0) return 0;
  const symbolRate = safeDivide(bandwidthHz, 1 + PRACTICAL_THROUGHPUT.rollOffFactor, 0);
  return symbolRate * scheme.bitsPerSymbol * PRACTICAL_THROUGHPUT.protocolEfficiency;
}

/** Höchste Modulationsart, die der Störabstand noch trägt. */
export function achievableModulation(snrDb: number): ModulationScheme | null {
  const suitable = MODULATION_SCHEMES.filter((entry) => snrDb >= entry.requiredSnrDb);
  return suitable.length > 0 ? suitable[suitable.length - 1] : null;
}

/** Ein Punkt der Shannon-Kennlinie */
export interface ShannonPoint {
  snr: number;
  capacity: number;
}

/** Kennlinie der spektralen Effizienz über dem Störabstand. */
export const SHANNON_CURVE: ShannonPoint[] = (() => {
  const points: ShannonPoint[] = [];
  for (let snr = SNR_MIN_DB; snr <= SNR_MAX_DB; snr += CURVE_STEP_DB) {
    points.push({ snr, capacity: calculateSpectralEfficiency(snr) });
  }
  return points;
})();

/**
 * Störabstand in dB, den Shannon für eine spektrale Effizienz mindestens
 * verlangt: SNR = 2^(C/B) − 1.
 */
export function shannonLimitDb(bitsPerSecondPerHertz: number): number {
  return 10 * safeLog(Math.pow(2, bitsPerSecondPerHertz) - 1, 10, -Infinity);
}
