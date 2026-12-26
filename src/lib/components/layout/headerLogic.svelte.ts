/**
 * Zustand und DOM-nahe Helfer des Kopfbereichs.
 *
 * Ausgelagert, damit `Header.svelte` unter der 300-Zeilen-Grenze bleibt und
 * die Entscheidungen ohne Komponente prüfbar sind.
 */

/** Aufklappbare Blätter des Kopfs. Es ist höchstens eines offen. */
export type SheetId = 'seiten' | 'kapitel' | 'geschwister' | 'abschnitte' | 'mobil';

/**
 * Offenes Blatt samt dem Schalter, der es geöffnet hat. Escape schließt und
 * gibt den Fokus an diesen Schalter zurück; ein Klick ins Leere schließt nur.
 */
export class HeaderSheets {
  open = $state<SheetId | null>(null);
  #trigger: HTMLElement | null = null;

  toggle(id: SheetId, trigger: HTMLElement): void {
    if (this.open === id) {
      this.close();
      return;
    }
    this.open = id;
    this.#trigger = trigger;
  }

  close(returnFocus = false): void {
    if (this.open === null) return;
    this.open = null;
    if (returnFocus) this.#trigger?.focus();
    this.#trigger = null;
  }
}

/**
 * Verlässt der Fokus den Bereich? Ein leeres `relatedTarget` — etwa ein
 * Mausklick ins Leere — zählt nicht; darum kümmert sich der Klick-Handler.
 */
export function focusLeaves(container: HTMLElement | null, related: EventTarget | null): boolean {
  if (!container) return false;
  const next = related as Node | null;
  return next !== null && !container.contains(next);
}

/**
 * Pfeiltasten als Zugabe zum Tabulator: ab und auf wandern durch die Links
 * eines Blatts, Pos1 und Ende springen an den Rand. Gibt `true` zurück, wenn
 * die Taste verarbeitet wurde.
 */
export function sheetKeydown(event: KeyboardEvent, links: HTMLElement[]): boolean {
  if (links.length === 0) return false;
  const index = links.indexOf(document.activeElement as HTMLElement);
  const target = {
    ArrowDown: () => links[(index + 1) % links.length],
    ArrowUp: () => links[index <= 0 ? links.length - 1 : index - 1],
    Home: () => links[0],
    End: () => links[links.length - 1]
  }[event.key];
  if (!target) return false;
  event.preventDefault();
  target().focus();
  return true;
}
