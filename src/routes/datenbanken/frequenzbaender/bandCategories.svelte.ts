/**
 * Kategorien, Ausbreitungsmodi und Formatierung der Frequenzband-Seite.
 */

import {
  AMATEUR_FREQUENCY_BANDS,
  BROADCAST_FREQUENCY_BANDS,
  IEEE_FREQUENCY_BANDS,
  ITU_FREQUENCY_BANDS,
  NATO_FREQUENCY_BANDS,
  type FrequencyBandCategory,
  type FrequencyBandDetail,
  type PropagationModeType
} from '$lib/data/frequencyBands';
import { FREQUENCY_UNITS } from '$lib/data/units';
import { shortFrequencyRange } from '$lib/components/plot';

/** Die fünf Bandsysteme als Reiter. */
export const BAND_TABS: {
  id: FrequencyBandCategory;
  label: string;
  bands: FrequencyBandDetail[];
}[] = [
  { id: 'itu', label: 'ITU', bands: ITU_FREQUENCY_BANDS },
  { id: 'ieee', label: 'IEEE-Radar', bands: IEEE_FREQUENCY_BANDS },
  { id: 'nato', label: 'NATO', bands: NATO_FREQUENCY_BANDS },
  { id: 'amateur', label: 'Amateurfunk', bands: AMATEUR_FREQUENCY_BANDS },
  { id: 'broadcast', label: 'Rundfunk', bands: BROADCAST_FREQUENCY_BANDS }
];

/** Einheiten der Frequenzsuche. */
export const SEARCH_UNITS = FREQUENCY_UNITS.filter((unit) => unit.id !== 'THz');

/** Suchbereich: 3 Hz bis 300 GHz. */
export const SEARCH_MIN_HZ = 3;
export const SEARCH_MAX_HZ = 3e11;

/** Kurzname der vorherrschenden Ausbreitung. */
export const PROPAGATION_LABELS: Record<PropagationModeType, string> = {
  submarine: 'durch Meerwasser',
  groundWave: 'Bodenwelle',
  skyWave: 'Raumwelle',
  lineOfSight: 'Sichtverbindung',
  mixed: 'Boden- und Raumwelle'
};

/** Frequenzbereich eines Bandes als Text. */
export function bandRange(band: FrequencyBandDetail): string {
  return shortFrequencyRange(band.frequencyHz.min, band.frequencyHz.max, 7);
}

/** Geometrische Mitte in Hz für den Sprung ins Spektrum. */
export function bandCenterHz(band: FrequencyBandDetail): number {
  return Math.round(Math.sqrt(band.frequencyHz.min * band.frequencyHz.max));
}
