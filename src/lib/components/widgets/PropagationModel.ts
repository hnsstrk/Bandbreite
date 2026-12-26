/**
 * Logik des Ausbreitungs-Sandkastens (W9): Radiohorizont aus den Antennenhöhen,
 * dominierender Ausbreitungsmodus aus der Frequenz, Sprungdistanz/Skip-Zone und
 * MUF aus `$lib/data/propagation`. Gezeichnet wird in `PropagationWidget.svelte`.
 */
import {
  calculateRadioHorizon,
  calculateMaxLOSDistance,
  calculateSkipDistanceForFrequency,
  estimateGroundWaveRangeKm,
  estimateMUF,
  PROPAGATION_GROUND_WAVE,
  PROPAGATION_SKY_WAVE,
  SKIP_ZONE_PARAMS
} from '$lib/data/propagation';
import { IONOSPHERE_PARAMETERS } from '$lib/data/constants';
import { criticalFrequency } from '$lib/components/charts/ionosphericData';
import { REFERENCE_SOLAR_FLUX } from '$lib/utils/criticalFrequencyF2';

/** Reglerbereiche des Widgets */
export const PROPAGATION_LIMITS = {
  heightM: { min: 1, max: 500, defaultTx: 30, defaultRx: 10 },
  frequencyHz: { min: 30e3, max: 3e9, default: 7.1e6 }
} as const;

export type PropagationModeId = 'bodenwelle' | 'raumwelle' | 'sichtlinie';

export const MODE_LABELS: Record<PropagationModeId, string> = {
  bodenwelle: 'Bodenwelle',
  raumwelle: 'Raumwelle',
  sichtlinie: 'Sichtverbindung'
};

/**
 * Dominierender Modus nach Frequenzbereich der Projektdaten.
 *
 * Unter 3 MHz zeigt das Modell nur die Bodenwelle. Nachts kommt zwischen etwa
 * 150 und 1700 kHz eine Raumwelle hinzu, mittags liegt sie im Jahresmedian rund
 * 43 dB tiefer (ITU-R P.1147-4, Geltungsbereich und Anhang 2). Die Fußnote des
 * Widgets nennt diese Grenze.
 */
export function classifyMode(frequencyHz: number): PropagationModeId {
  if (frequencyHz < PROPAGATION_GROUND_WAVE.frequencyRangeHz.max) return 'bodenwelle';
  if (frequencyHz <= PROPAGATION_SKY_WAVE.frequencyRangeHz.max) return 'raumwelle';
  return 'sichtlinie';
}

/**
 * Bodenwellenreichweite als Faustregel — gerechnet wird in
 * `$lib/data/propagation`; hier nur weitergereicht, damit die bisherigen
 * Importpfade des Widgets bestehen bleiben.
 */
export { estimateGroundWaveRangeKm };

export interface PropagationScene {
  mode: PropagationModeId;
  horizonTxKm: number;
  horizonRxKm: number;
  /** Maximale Sichtverbindungsdistanz (Summe beider Horizonte) in km */
  losMaxKm: number;
  groundWaveRangeKm: number;
  /** Sprungdistanz in km; null = keine Reflexion (f über der MUF) */
  skipDistanceKm: number | null;
  /** Tote Zone zwischen Bodenwelle und erster Raumwelle in km (null = keine) */
  skipZone: { fromKm: number; toKm: number } | null;
  /** MUF für die Referenzdistanz 3000 km in MHz */
  mufKm3000MHz: number;
  reflectionHeightKm: number;
  /** foF2 am Mittag oder um Mitternacht beim Bezugswert der Sonnenaktivität */
  foF2MHz: number;
}

export function computePropagationScene(
  txHeightM: number,
  rxHeightM: number,
  frequencyHz: number,
  isDay: boolean
): PropagationScene {
  const mode = classifyMode(frequencyHz);
  const foF2MHz = criticalFrequency(REFERENCE_SOLAR_FLUX, !isDay);
  const reflectionHeightKm = isDay
    ? SKIP_ZONE_PARAMS.reflectionHeightKm.day
    : SKIP_ZONE_PARAMS.reflectionHeightKm.night;
  const frequencyMHz = frequencyHz / 1e6;

  const horizonTxKm = calculateRadioHorizon(txHeightM, true);
  const horizonRxKm = calculateRadioHorizon(rxHeightM, true);
  const losMaxKm = calculateMaxLOSDistance(txHeightM, rxHeightM, true);
  const groundWaveRangeKm = estimateGroundWaveRangeKm(frequencyHz);

  let skipDistanceKm: number | null = null;
  if (mode !== 'sichtlinie') {
    skipDistanceKm = calculateSkipDistanceForFrequency(frequencyMHz, foF2MHz, reflectionHeightKm);
  }

  const skipZone =
    skipDistanceKm !== null && skipDistanceKm > groundWaveRangeKm
      ? { fromKm: groundWaveRangeKm, toKm: skipDistanceKm }
      : null;

  return {
    mode,
    horizonTxKm,
    horizonRxKm,
    losMaxKm,
    groundWaveRangeKm,
    skipDistanceKm,
    skipZone,
    mufKm3000MHz: estimateMUF(
      foF2MHz,
      IONOSPHERE_PARAMETERS.mufReferenceDistanceKm,
      reflectionHeightKm
    ),
    reflectionHeightKm,
    foF2MHz
  };
}
