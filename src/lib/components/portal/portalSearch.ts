/**
 * Treffer des Suchfelds auf der Startseite.
 *
 * Anders als die Befehlspalette zeigt das Feld eine kurze, nach Güte sortierte
 * Liste statt Gruppen; der Typ steht als Angabe rechts. Eine Frequenz führt
 * zuerst ins Spektrum und nennt dann, was dort liegt.
 */
import { SEARCH_GROUPS, type SearchEntry } from '$lib/data/searchIndex';
import { entriesForFrequency, parseFrequencyQuery, searchEntries } from '$lib/utils/search';
import {
  allResultsItem,
  frequencyActions
} from '$lib/components/layout/commandPaletteLogic.svelte';

export interface PortalHit {
  id: string;
  title: string;
  subtitle?: string;
  /** Art des Treffers, z. B. „Frequenzbänder". */
  kind: string;
  href: string;
}

/** Höchstzahl der Treffer im Feld; alle übrigen stehen auf der Suchseite. */
export const MAX_HITS = 8;

const KIND = new Map(SEARCH_GROUPS.map((group) => [group.type, group.label]));

const toHit = (entry: SearchEntry): PortalHit => ({
  id: entry.id,
  title: entry.title,
  subtitle: entry.subtitle,
  kind: KIND.get(entry.type) ?? '',
  href: entry.href
});

/** Trefferliste zu einer Eingabe; der letzte Eintrag führt zur Suchseite. */
export function portalHits(query: string): PortalHit[] {
  if (!query.trim()) return [];
  const frequency = parseFrequencyQuery(query);
  const hits = frequency
    ? [
        ...frequencyActions(frequency.hz)
          .sort((a, b) => Number(b.id === 'freq:spektrum') - Number(a.id === 'freq:spektrum'))
          .map((item) => ({
            id: item.id,
            title: item.label,
            subtitle: item.sublabel,
            kind: 'Frequenz',
            href: item.href
          })),
        ...entriesForFrequency(frequency.hz, undefined, MAX_HITS / 2).map(toHit)
      ]
    : searchEntries(query, undefined, MAX_HITS).map(toHit);
  if (hits.length === 0) return [];

  const all = allResultsItem(query);
  return [
    ...hits,
    { id: all.id, title: all.label, subtitle: all.sublabel, kind: '', href: all.href }
  ];
}
