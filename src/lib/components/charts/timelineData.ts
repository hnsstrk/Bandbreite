/**
 * Achse, Filter und Spuren der Fernmeldegeschichte ({@link HistoricalTimeline}).
 * Die Ereignisse selbst stehen in `data/history.ts`.
 */

import {
  CATEGORY_CONFIG,
  HISTORICAL_EVENTS,
  type HistoricalEvent,
  type HistoryCategory
} from '$lib/data/history';
import type { TimelineLane } from './TimelineLanes.svelte';

/** Dargestellter Zeitraum: vom elektrischen Telegrafen bis heute. */
export const MIN_YEAR = 1835;
export const MAX_YEAR = 2030;

/** Alle Kategorien mit deutschem Namen und Anzahl der Ereignisse. */
export const CATEGORY_ENTRIES = (Object.keys(CATEGORY_CONFIG) as HistoryCategory[]).map(
  (category) => ({
    id: category,
    label: CATEGORY_CONFIG[category].nameDE,
    count: HISTORICAL_EVENTS.filter((event) => event.category === category).length
  })
);

/** Jahresmarken im gewünschten Abstand. */
export function yearTicks(step: number): number[] {
  const ticks: number[] = [];
  for (let year = Math.ceil(MIN_YEAR / step) * step; year <= MAX_YEAR; year += step)
    ticks.push(year);
  return ticks;
}

/**
 * Filtert die Ereignisse nach Kategorien und Bedeutung, sortiert nach Jahr.
 * Eine leere Auswahl heißt: alle Kategorien.
 */
export function filterEvents(
  categories: ReadonlySet<HistoryCategory>,
  onlyMajor: boolean
): HistoricalEvent[] {
  return HISTORICAL_EVENTS.filter(
    (event) =>
      (categories.size === 0 || categories.has(event.category)) &&
      (!onlyMajor || event.significance === 'major')
  ).sort((a, b) => a.year - b.year);
}

/** Jahr oder Zeitraum als Text. */
export function yearLabel(event: HistoricalEvent): string {
  return event.yearEnd ? `${event.year}–${event.yearEnd}` : String(event.year);
}

/** Eine Spur je Kategorie, geordnet nach ihrem ersten Ereignis; leere entfallen. */
export function categoryLanes(events: readonly HistoricalEvent[]): TimelineLane[] {
  return CATEGORY_ENTRIES.map(({ id, label }) => ({
    id,
    name: label,
    events: events
      .filter((event) => event.category === id)
      .map((event) => ({
        id: event.id,
        name: `${event.year} ${event.titleDE}`,
        from: event.year,
        to: event.yearEnd,
        minor: event.significance !== 'major'
      }))
  }))
    .filter((lane) => lane.events.length > 0)
    .sort((a, b) => a.events[0].from - b.events[0].from);
}
