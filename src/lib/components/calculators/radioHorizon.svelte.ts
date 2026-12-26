/**
 * Bereiche und Vorgaben des Radiohorizont-Rechners.
 *
 * Gerechnet wird nicht hier: `horizonDistanceKm`, `losDistanceKm` und
 * `horizonFactor` stehen in `$lib/data/propagation`.
 */

import { REFRACTION_FACTOR_K, K_FACTOR_MAX, K_FACTOR_MIN } from '$lib/data/propagation';
import type { ParamSpecs } from '$lib/utils/urlState.svelte';
import type { PresetChip } from './presetChipsLogic.svelte';

/** Antennenhöhe: 1 m bis 12 km (Reiseflughöhe), logarithmisch. */
export const HEIGHT_MIN_M = 1;
export const HEIGHT_MAX_M = 12000;

/** Einheiten der Höheneingabe. */
export const HEIGHT_UNITS = [
  { id: 'm', symbol: 'm', factor: 1 },
  { id: 'km', symbol: 'km', factor: 1000 }
];

export { K_FACTOR_MAX, K_FACTOR_MIN };

export const RADIO_HORIZON_PARAMS = {
  h1: { default: 10, min: HEIGHT_MIN_M, max: HEIGHT_MAX_M },
  h2: { default: 1.5, min: HEIGHT_MIN_M, max: HEIGHT_MAX_M },
  k: { default: REFRACTION_FACTOR_K, min: K_FACTOR_MIN, max: K_FACTOR_MAX }
} satisfies ParamSpecs;

/**
 * Typische Aufbauhöhen.
 * Quellen: Reiseflughöhe der Verkehrsluftfahrt ≈ 10 km (ICAO Annex 2,
 * Flugflächen 290–410); die übrigen Werte sind übliche Praxiswerte.
 */
export const HEIGHT_PRESETS: PresetChip[] = [
  { id: 'handheld', label: 'Handfunkgerät 1,5 m', value: 1.5, hint: 'Antenne in Kopfhöhe' },
  { id: 'roof', label: 'Hausantenne 10 m', value: 10, hint: 'Dachmontage im Einfamilienhaus' },
  { id: 'mast', label: 'Sendemast 100 m', value: 100, hint: 'UKW- oder Mobilfunkstandort' },
  { id: 'aircraft', label: 'Flugzeug 10 km', value: 10000, hint: 'Reiseflughöhe' }
];

/** Vorgaben des k-Faktors. */
export const K_FACTOR_PRESETS: PresetChip[] = [
  { id: 'geometrisch', label: 'geometrisch 1,0', value: K_FACTOR_MIN, hint: 'gerader Strahl' },
  { id: 'standard', label: 'Standard 4/3', value: REFRACTION_FACTOR_K, hint: 'Standardatmosphäre' },
  { id: 'super', label: 'Superrefraktion 1,5', value: K_FACTOR_MAX, hint: 'stärker gebrochen' }
];

/**
 * Kennzeichnung der Refraktionslage nach ITU-R P.834: k unter 4/3
 * Subrefraktion, k ≈ 4/3 Standardatmosphäre, k darüber Superrefraktion.
 * Ducts entstehen erst bei einem Gradienten unter −157 N/km (P.834-9, 7), also
 * weit außerhalb des Reglers: k = 1,5 entspricht rund −52 N/km.
 */
export function refractionLabel(kFactor: number): string {
  if (kFactor < 1.15) return 'Subrefraktion: Der Horizont rückt näher';
  if (kFactor < 1.45) return 'Standardatmosphäre: 4/3 des Erdradius';
  return 'Superrefraktion: Der Horizont rückt weiter weg';
}
