/**
 * Resonanzen und Fenster der Gasdämpfung zwischen 1 und 350 GHz sowie der
 * Reglerbereich des Wasserdampfs. Gerechnet wird in
 * `$lib/utils/atmosphericAttenuation` nach ITU-R P.676-13.
 */
import { ABSORPTION_PEAKS } from '$lib/utils/atmosphericAttenuation';
import { ATMOSPHERIC_ABSORPTION_PEAKS, STANDARD_WATER_VAPOR_DENSITY } from '$lib/data/constants';

/** Frequenzbereich der Marken in GHz */
export const WINDOW_CURVE_MIN_GHZ = 1;
export const WINDOW_CURVE_MAX_GHZ = 350;

/** Reglerbereich der Wasserdampfdichte in g/m³ */
export const WATER_VAPOR_LIMITS = {
  min: 0,
  max: 30,
  default: STANDARD_WATER_VAPOR_DENSITY
} as const;

export interface WindowMarker {
  id: string;
  frequencyGHz: number;
  label: string;
  kind: 'peak' | 'window';
}

/** Resonanzen (aus den Projektkonstanten) und Fenster im Kurvenbereich */
export const WINDOW_MARKERS: WindowMarker[] = [
  ...ATMOSPHERIC_ABSORPTION_PEAKS.filter(
    (peak) =>
      peak.peakFrequencyGHz >= WINDOW_CURVE_MIN_GHZ && peak.peakFrequencyGHz <= WINDOW_CURVE_MAX_GHZ
  ).map((peak) => ({
    id: peak.id,
    frequencyGHz: peak.peakFrequencyGHz,
    label: `${peak.molecule === 'H2O' ? 'H₂O' : 'O₂'} ${Math.round(peak.peakFrequencyGHz)} GHz`,
    kind: 'peak' as const
  })),
  ...ABSORPTION_PEAKS.windows
    .filter((window) => window.frequency <= WINDOW_CURVE_MAX_GHZ)
    .map((window) => ({
      id: `window-${window.frequency}`,
      frequencyGHz: window.frequency,
      label: `${window.frequency} GHz`,
      kind: 'window' as const
    }))
];
