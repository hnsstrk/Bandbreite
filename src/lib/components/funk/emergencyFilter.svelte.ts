/**
 * Filter- und Anzeigelogik der Not- und Sicherheitsfrequenzen.
 *
 * Die Tabelle auf `/wissen/funktechnik/notfrequenzen/` ist eine reine
 * Nachschlagehilfe; die Logik hier bestimmt, was zu einer Sucheingabe passt und
 * wie eine Frequenzangabe lesbar wird.
 */

import {
  EMERGENCY_FREQUENCIES,
  type EmergencyDomain,
  type EmergencyFrequency,
  type EmergencyPurpose
} from '$lib/data/emergencyFrequencies';
import { shortFrequency, shortFrequencyRange, shortNumber } from '$lib/components/plot/format';

/** Anzeigetexte der Fachbereiche. */
export const DOMAIN_LABELS: Record<EmergencyDomain, string> = {
  see: 'Seefunk',
  luft: 'Flugfunk',
  land: 'Landfunk und BOS',
  satellit: 'Satellitengestützt',
  amateur: 'Amateurfunk',
  jedermann: 'Jedermannfunk'
};

/** Anzeigetexte der Einsatzzwecke. */
export const PURPOSE_LABELS: Record<EmergencyPurpose, string> = {
  notruf: 'Notruf',
  anruf: 'Anruf und Verkehrsaufnahme',
  sicherheit: 'Sicherheit und Warnung',
  ortung: 'Ortung und Peilung',
  ueberwachung: 'Überwachung',
  historisch: 'historisch'
};

/** Filterzustand der Tabelle. */
export interface EmergencyFilter {
  domain: EmergencyDomain | 'alle';
  purpose: EmergencyPurpose | 'alle';
  query: string;
}

/** Leerer Filter — zeigt alle Einträge. */
export const EMPTY_EMERGENCY_FILTER: EmergencyFilter = {
  domain: 'alle',
  purpose: 'alle',
  query: ''
};

/** Stellen, mit denen auch 2187,5 kHz und 446,00625 MHz ungerundet erscheinen. */
const EXACT_DIGITS = 8;

/** Lesbare Frequenzangabe: Einzelfrequenz, Kanalliste oder Bereich. */
export function frequencyLabel(entry: EmergencyFrequency): string {
  if (entry.channelsHz && entry.channelsHz.length > 0) {
    // Alle Kanallisten liegen im MHz-Bereich; die Einheit steht einmal am Ende.
    return `${entry.channelsHz.map((hz) => shortNumber(hz / 1e6, EXACT_DIGITS)).join(' · ')} MHz`;
  }
  if (entry.frequencyMaxHz && entry.frequencyMaxHz > entry.frequencyHz) {
    return shortFrequencyRange(entry.frequencyHz, entry.frequencyMaxHz, EXACT_DIGITS);
  }
  return shortFrequency(entry.frequencyHz, EXACT_DIGITS);
}

/** Sortierschlüssel: die niedrigste beteiligte Frequenz. */
export function sortKeyHz(entry: EmergencyFrequency): number {
  if (entry.channelsHz && entry.channelsHz.length > 0) return Math.min(...entry.channelsHz);
  return entry.frequencyHz;
}

/** Trifft der Suchbegriff auf den Eintrag zu? */
export function matchesQuery(entry: EmergencyFrequency, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) return true;
  const haystack = [
    entry.nameDE,
    entry.descriptionDE,
    entry.modulationDE,
    entry.source,
    DOMAIN_LABELS[entry.domain],
    PURPOSE_LABELS[entry.purpose],
    frequencyLabel(entry)
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(needle);
}

/** Gefilterte und nach Frequenz sortierte Einträge. */
export function filterEmergency(
  filter: EmergencyFilter,
  entries: EmergencyFrequency[] = EMERGENCY_FREQUENCIES
): EmergencyFrequency[] {
  return entries
    .filter((entry) => filter.domain === 'alle' || entry.domain === filter.domain)
    .filter((entry) => filter.purpose === 'alle' || entry.purpose === filter.purpose)
    .filter((entry) => matchesQuery(entry, filter.query))
    .sort((a, b) => sortKeyHz(a) - sortKeyHz(b));
}

/** Bereiche mit Anzahl der Einträge, für die Filterauswahl. */
export function domainCounts(
  entries: EmergencyFrequency[] = EMERGENCY_FREQUENCIES
): { id: EmergencyDomain; label: string; count: number }[] {
  const order = Object.keys(DOMAIN_LABELS) as EmergencyDomain[];
  return order
    .map((id) => ({
      id,
      label: DOMAIN_LABELS[id],
      count: entries.filter((entry) => entry.domain === id).length
    }))
    .filter((domain) => domain.count > 0);
}
