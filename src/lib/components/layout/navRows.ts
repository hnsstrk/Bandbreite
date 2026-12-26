/**
 * Datenmodell der zweiten Kopfzeile und der Tafel „Alle Seiten".
 *
 * Zeile 2 zeigt immer genau **eine** Ebene: auf Ebene 2 alle Seiten des
 * Bereichs, auf Ebene 3 die Seiten des Kapitels. Grundlage ist der
 * Navigationsbaum, nicht die Adresse. Die Lernpfade stehen als dynamische
 * Route nicht im Baum und kommen hier aus ihrer eigenen Datenquelle dazu.
 */
import {
  NAV_AREAS,
  getHubChildren,
  getNavTrail,
  normalizeHref,
  type NavNode
} from '$lib/data/navigation';
import { LEARNING_PATHS, LEARNING_PATHS_HREF, learningPathHref } from '$lib/data/learningPaths';

const PATH_NODES: NavNode[] = LEARNING_PATHS.map((path) => ({
  id: `wissen.lernpfade.${path.id}`,
  label: path.title,
  href: learningPathHref(path.id),
  status: 'live'
}));

/** Unterseiten eines Knotens, bei den Lernpfaden die einzelnen Pfade. */
export function entriesOf(node: NavNode): NavNode[] {
  return node.href === LEARNING_PATHS_HREF ? PATH_NODES : getHubChildren(node.href);
}

export interface SectionRowModel {
  /** Bereich, zu dem die Seite gehört. */
  area: NavNode;
  /** Kapitel auf Ebene 3; auf Ebene 2 leer. */
  chapter?: NavNode;
  /** Knoten, dessen Unterseiten die Zeile zeigt: Kapitel oder Bereich. */
  owner: NavNode;
  entries: NavNode[];
  /** Aktueller Eintrag; leer auf der Übersicht selbst. */
  current?: NavNode;
  /** Kapitel des Bereichs für den Kapitelschalter; auf Ebene 2 leer. */
  chapters: NavNode[];
}

/** Inhalt der zweiten Zeile oder `null`, wo sie entfällt (Start, Suche, Spektrum, Fußseiten). */
export function sectionRow(pathname: string): SectionRowModel | null {
  const path = normalizeHref(pathname);
  const [area, second] = getNavTrail(path);
  if (!area || !NAV_AREAS.includes(area)) return null;

  const chapter = second && entriesOf(second).length > 0 ? second : undefined;
  const owner = chapter ?? area;
  const entries = entriesOf(owner);
  if (entries.length === 0) return null;

  return {
    area,
    chapter,
    owner,
    entries,
    current: entries.find((entry) => entry.href === path),
    chapters: chapter ? getHubChildren(area.href) : []
  };
}

/** `aria-current` eines Bereichslinks: Seite selbst, Vorfahre oder nichts. */
export function areaCurrent(area: NavNode, pathname: string): 'page' | 'true' | undefined {
  const path = normalizeHref(pathname);
  if (area.href === path) return 'page';
  return getNavTrail(path)[0]?.id === area.id ? 'true' : undefined;
}
