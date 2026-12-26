/**
 * Abschnitte der aktuellen Seite für „Auf dieser Seite".
 *
 * Gelesen werden die Überschriften `h2[id]` im Hauptbereich — so braucht keine
 * Seite eine zweite Liste zu pflegen. Der aktuelle Abschnitt ist der letzte,
 * dessen Überschrift schon unter dem klebenden Kopf hindurch ist.
 */

export interface PageSection {
  id: string;
  label: string;
}

/** Unterkante des klebenden Kopfs plus Abstand eines Sprungziels, in Pixeln. */
const SPY_LINE_PX = 200;

/** Von `$props.id()` erzeugte Kennungen — als Sprungziel in der Adresse unbrauchbar. */
const GENERATED_ID = /^[sc]\d+$/;

/** Überschriften mit brauchbarer Kennung; der Sprunglink „#" zählt nicht zum Text. */
export function readSections(root: ParentNode): PageSection[] {
  return Array.from(root.querySelectorAll<HTMLElement>('h2[id]'))
    .filter((heading) => heading.id !== 'verwandte-themen' && !GENERATED_ID.test(heading.id))
    .map((heading) => {
      const copy = heading.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('a[href^="#"]').forEach((anchor) => anchor.remove());
      return { id: heading.id, label: (copy.textContent ?? '').replace(/\s+/g, ' ').trim() };
    })
    .filter((section) => section.label !== '');
}

export class PageSections {
  items = $state.raw<PageSection[]>([]);
  activeId = $state<string | null>(null);

  readonly active = $derived(this.items.find((item) => item.id === this.activeId));

  /** Nach jedem Seitenwechsel neu lesen. */
  read(): void {
    const main = document.getElementById('main-content');
    this.items = main ? readSections(main) : [];
    this.track();
  }

  /** Aktuellen Abschnitt aus der Rollposition bestimmen. */
  track(): void {
    let current: string | null = null;
    for (const item of this.items) {
      const top = document.getElementById(item.id)?.getBoundingClientRect().top;
      if (top !== undefined && top <= SPY_LINE_PX) current = item.id;
    }
    this.activeId = current;
  }
}
