/** Zustand der Funkanwendungen: Ausschnitt, Hervorhebung, Filter, Auswahl und Sortierung. */
import type { ApplicationCategory } from '$lib/data/applications';
import { centerWindow, fitWindow, type Domain } from '$lib/components/plot/domainWindow';
import { clamp } from '$lib/utils/handlers';
import {
  ENTRIES,
  centerHz,
  isClassShown,
  isInWindow,
  matchesQuery,
  sortEntries,
  startsDescending,
  type Entry,
  type PowerClass,
  type SortKey,
  type Sorting
} from './applicationModel';

interface WindowPreset {
  id: string;
  label: string;
  window: Domain;
  /** Frequenz, die im gekürzten Ausschnitt sichtbar bleibt */
  anchor?: number;
}

export const FULL_WINDOW: Domain = [3, 3e11];

export const WINDOW_PRESETS: readonly WindowPreset[] = [
  { id: 'overview', label: 'Übersicht', window: [1e5, 1e11], anchor: 1e9 },
  { id: 'low', label: 'Unter 300 kHz', window: [3, 3e5], anchor: 1e4 },
  { id: 'shortwave', label: 'Kurzwelle', window: [1.5e6, 3.2e7] },
  { id: 'vhf-uhf', label: 'VHF und UHF', window: [6e7, 1e9] },
  { id: 'dense', label: '0,9 bis 7,2 GHz', window: [9e8, 7.2e9] },
  { id: 'high', label: 'Über 7 GHz', window: [7e9, 1e11] }
];

const START_HIGHLIGHT: (ApplicationCategory | null)[] = ['broadcast', 'mobile', 'radar'];
/** Kleinster Ausschnitt aus der Adresse und kleinster um einen Eintrag, in Dekaden */
const MIN_DECADES = 0.6;
const ENTRY_DECADES = 1;
/** Luft um einen breiten Eintrag */
const ENTRY_MARGIN = 1.5;
const INITIAL_PLOT_WIDTH = 750;
const MAX_QUERY = 100;

const decades = ([from, to]: Domain): number => Math.log10(to / from);

/** Ausschnitt um die geometrische Mitte, mindestens `width` Dekaden breit */
function widen([from, to]: Domain, width: number): Domain {
  const half = Math.max(decades([from, to]), width) / 2;
  const middle = Math.log10(from * to) / 2;
  return [
    Math.max(FULL_WINDOW[0], 10 ** (middle - half)),
    Math.min(FULL_WINDOW[1], 10 ** (middle + half))
  ];
}

export class ApplicationView {
  /** Breite der Zeichenfläche in px, vom Diagramm gemessen */
  plotWidth = $state(INITIAL_PLOT_WIDTH);
  presetId = $state<string | null>(WINDOW_PRESETS[0].id);
  /** Drei Plätze mit fester Farbe; ein Platz kann leer sein */
  highlighted = $state.raw<(ApplicationCategory | null)[]>(START_HIGHLIGHT);
  classes = $state.raw<Record<PowerClass, boolean>>({ radiated: true, transmitter: true });
  query = $state('');
  onlyWindow = $state(false);
  onlyReview = $state(false);
  sorting = $state.raw<Sorting>({ key: 'frequency', descending: false });
  selectedId = $state<string | null>(null);
  /** Einzelheiten stehen dort, wo gewählt wurde. */
  origin = $state<'plot' | 'list'>('plot');

  #window = $state.raw<Domain>(WINDOW_PRESETS[0].window);
  #anchor = $state<number | undefined>(WINDOW_PRESETS[0].anchor);

  /** Sichtbarer Ausschnitt: gekürzt, bis jede Dekade lesbar ist */
  readonly shown: Domain = $derived(fitWindow(this.#window, this.plotWidth, this.#anchor));
  readonly selected: Entry | undefined = $derived(
    ENTRIES.find((entry) => entry.id === this.selectedId)
  );
  /** Einträge im Diagramm; die Suche blendet dort nur ab */
  readonly inPlot: Entry[] = $derived(
    ENTRIES.filter((entry) => isInWindow(entry, this.shown) && isClassShown(entry, this.classes))
  );
  readonly inList: Entry[] = $derived(
    sortEntries(
      ENTRIES.filter(
        (entry) =>
          this.matches(entry) &&
          isClassShown(entry, this.classes) &&
          (!this.onlyWindow || isInWindow(entry, this.shown)) &&
          (!this.onlyReview || entry.review !== undefined)
      ),
      this.sorting
    )
  );

  matches(entry: Entry): boolean {
    return matchesQuery(entry, this.query.trim());
  }

  selectPreset(id: string): void {
    const preset = WINDOW_PRESETS.find((entry) => entry.id === id);
    if (!preset) return;
    this.#window = preset.window;
    this.#anchor = preset.anchor;
    this.presetId = id;
  }

  /** Verschiebt den Ausschnitt um seine halbe Breite: −1 zu tieferen, 1 zu höheren Frequenzen. */
  shift(direction: -1 | 1): void {
    const [from, to] = this.shown;
    const factor = 10 ** ((decades(this.shown) / 2) * direction);
    const limited = clamp(factor, FULL_WINDOW[0] / from, FULL_WINDOW[1] / to);
    this.#moveTo([from * limited, to * limited]);
  }

  /** Setzt einen Eintrag in die Mitte des Ausschnitts. */
  showEntry(entry: Entry): void {
    const width = Math.max(decades([entry.from, entry.to]) * ENTRY_MARGIN, ENTRY_DECADES);
    this.#moveTo(widen([entry.from, entry.to], width));
  }

  toggleCategory(category: ApplicationCategory): void {
    const next = [...this.highlighted];
    const place = next.indexOf(category);
    if (place >= 0) next[place] = null;
    else {
      const free = next.indexOf(null);
      next[free >= 0 ? free : next.length - 1] = category;
    }
    this.highlighted = next;
  }

  /** Eine Leistungsart bleibt immer an: Die letzte auszuschalten wechselt zur anderen. */
  toggleClass(kind: PowerClass): void {
    const other: PowerClass = kind === 'radiated' ? 'transmitter' : 'radiated';
    const on = !this.classes[kind];
    this.classes = { ...this.classes, [kind]: on, [other]: on ? this.classes[other] : true };
  }

  sortBy(key: SortKey): void {
    const same = this.sorting.key === key;
    this.sorting = { key, descending: same ? !this.sorting.descending : startsDescending(key) };
  }

  select(id: string | null, origin: 'plot' | 'list' = 'plot'): void {
    this.selectedId = id;
    this.origin = origin;
  }

  /** Wählt im Diagramm den nächsten Eintrag nach Frequenz; so sind auch verdeckte erreichbar. */
  step(direction: -1 | 1): void {
    const row = this.inPlot
      .filter((entry) => this.matches(entry))
      .sort((a, b) => a.from - b.from || a.to - b.to);
    if (row.length === 0) return;
    const at = row.findIndex((entry) => entry.id === this.selectedId);
    const start = direction === 1 ? 0 : row.length - 1;
    this.select(row[at < 0 ? start : (at + direction + row.length) % row.length].id);
  }

  /** Wählt am Zeiger; ein weiterer Klick geht im Stapel zum nächsten. */
  selectFrom(stack: readonly Entry[]): void {
    if (stack.length === 0) return;
    const ids = ENTRIES.filter((entry) => stack.includes(entry)).map(({ id }) => id);
    const at = ids.indexOf(this.selectedId ?? '');
    this.select(at < 0 ? stack[0].id : ids[(at + 1) % ids.length]);
  }

  /** Zeigt den gewählten Eintrag auch dann in der Liste, wenn ein Filter ihn ausblendet. */
  revealInList(): void {
    if (this.inList.some((entry) => entry.id === this.selectedId)) return;
    this.query = '';
    this.onlyWindow = false;
    this.onlyReview = false;
    this.classes = { radiated: true, transmitter: true };
  }

  /** `?id=` wählt, `?q=` wählt eine Kennung oder sucht, `?von=&bis=` setzt den Ausschnitt in Hz. */
  readUrl(params: URLSearchParams): void {
    const [from, to] = ['von', 'bis'].map((key) => Number(params.get(key)));
    if (from > 0 && to > from) {
      this.#moveTo(widen([from, to], MIN_DECADES));
      this.onlyWindow = true;
    }
    const text = (params.get('q') ?? '').trim().slice(0, MAX_QUERY);
    const wanted = [params.get('id'), text];
    const entry = ENTRIES.find(({ id }) => wanted.includes(id));
    if (text && entry?.id !== text) this.query = text;
    if (!entry) return;
    this.select(entry.id);
    if (!isInWindow(entry, this.shown)) {
      this.#moveTo(centerWindow(this.shown, centerHz(entry), FULL_WINDOW));
    }
  }

  #moveTo(window: Domain): void {
    this.#window = window;
    this.#anchor = undefined;
    this.presetId = null;
  }
}
