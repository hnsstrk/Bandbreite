/**
 * Funkanwendungen für Diagramm und Liste: Leistung auf einer gemeinsamen Achse,
 * kurze Namen, Suche und Sortierung. Ohne DOM.
 */
import {
  ALL_APPLICATIONS,
  CATEGORY_NAMES,
  applicationPowerWatt,
  type ApplicationCategory,
  type ApplicationPowerValue,
  type RFApplication
} from '$lib/data/applications';
import { IEEE_BANDS, ITU_BANDS } from '$lib/data/bands';
import type { Domain } from '$lib/components/plot/domainWindow';
import { shortPower } from '$lib/components/plot/format';
import { DIPOLE_GAIN_LINEAR } from '$lib/utils/fieldStrength';

/** Abgestrahlte Leistung und Leistung am Sender trennt der Antennengewinn. */
export type PowerClass = 'radiated' | 'transmitter';

export interface PowerReading {
  /** Watt auf der gemeinsamen Achse; ERP ist in EIRP umgerechnet */
  watt: number;
  /** `null` bei reiner Eingangsleistung */
  kind: PowerClass | null;
  /** Art der Angabe: „EIRP", „am Sender, PEP" */
  label: string;
  /** Hinterlegter Wert, wenn er umgerechnet wurde: „50 W ERP" */
  original?: string;
  context: string;
}

export interface Entry {
  app: RFApplication;
  id: string;
  name: string;
  /** Name im Diagramm, ohne Zusatz in Klammern */
  shortName: string;
  from: number;
  to: number;
  category: ApplicationCategory;
  categoryName: string;
  typical?: PowerReading;
  max?: PowerReading;
  /** Hat einen Punkt auf der Leistungsachse */
  plotted: boolean;
  /** Grund, warum ein Wert noch geprüft wird */
  review?: string;
  haystack: string;
}

export const REGION_LABELS: Record<NonNullable<RFApplication['region']>, string> = {
  worldwide: 'weltweit',
  europe: 'Europa',
  usa: 'USA',
  asia: 'Asien'
};

const MEASURE_LABELS = { PEP: 'PEP', peak: 'Spitze' } as const;
const STAGE_LABELS = {
  radiated: 'abgestrahlt',
  transmitter: 'am Sender',
  input: 'Eingangsleistung'
} as const;

/** Leistungsangabe auf der gemeinsamen Achse. EMRP bleibt ohne Zuschlag (ITU-R BS.561-2). */
export function readPower(value: ApplicationPowerValue): PowerReading {
  const watt = applicationPowerWatt(value);
  const isErp = value.reference === 'ERP';
  const base = isErp ? 'EIRP' : (value.reference ?? STAGE_LABELS[value.stage]);
  return {
    watt: isErp ? watt * DIPOLE_GAIN_LINEAR : watt,
    kind: value.stage === 'input' ? null : value.stage,
    label: value.measure ? `${base}, ${MEASURE_LABELS[value.measure]}` : base,
    original: isErp ? `${shortPower(watt)} ERP` : undefined,
    context: value.context
  };
}

/** „Amateurfunk 70cm" → „Amateurfunk 70 cm", „BOS 4m-Band" → „BOS 4-m-Band" */
const spaceUnits = (name: string): string =>
  name.replace(/(\d)(m|cm)$/, '$1 $2').replace(/(\d)m-Band/, '$1-m-Band');

const ADDITION = /\s*\(([^)]*)\)/;

/** Kürzt Namen um den Zusatz in Klammern; er bleibt, wenn sonst zwei gleich hießen. */
export function shortNames(names: readonly string[]): string[] {
  const bare = names.map((name) => name.replace(ADDITION, ''));
  return names.map((name, i) =>
    bare.filter((other) => other === bare[i]).length > 1 ? name.replace(ADDITION, ' $1') : bare[i]
  );
}

function toEntry(app: RFApplication, shortName: string): Entry {
  const typical = app.power?.typical && readPower(app.power.typical);
  const max = app.power?.max && readPower(app.power.max);
  const categoryName = CATEGORY_NAMES[app.category].nameDE;
  const name = spaceUnits(app.nameDE);
  return {
    app,
    id: app.id,
    name,
    shortName,
    from: app.minHz,
    to: app.maxHz,
    category: app.category,
    categoryName,
    typical,
    max,
    plotted: Boolean(typical?.kind) && !app.nearField,
    review: app.pruefung,
    haystack: [
      app.id,
      name,
      app.nameDE,
      app.name,
      app.descriptionDE,
      app.description,
      app.standard,
      app.notes,
      app.power?.notes,
      typical?.context,
      max?.context,
      categoryName
    ]
      .join(' ')
      .toLowerCase()
  };
}

export function toEntries(applications: readonly RFApplication[]): Entry[] {
  const names = shortNames(applications.map((app) => spaceUnits(app.nameDE)));
  return applications.map((app, i) => toEntry(app, names[i]));
}

export const ENTRIES: readonly Entry[] = toEntries(ALL_APPLICATIONS);

/** Kategorien in der Reihenfolge der Daten mit Zahl der Einträge */
export const CATEGORIES = (Object.keys(CATEGORY_NAMES) as ApplicationCategory[])
  .map((id) => ({
    id,
    label: CATEGORY_NAMES[id].nameDE,
    count: ENTRIES.filter((entry) => entry.category === id).length
  }))
  .filter(({ count }) => count > 0);

/** Alle Wörter der Suche müssen vorkommen, gleich in welchem Feld. */
export function matchesQuery(entry: Entry, query: string): boolean {
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => entry.haystack.includes(word));
}

export const isInWindow = (entry: Entry, [from, to]: Domain): boolean =>
  entry.to > from && entry.from < to;

/** Einträge ohne typischen Wert hängen an keiner Leistungsart und bleiben immer. */
export const isClassShown = (entry: Entry, classes: Record<PowerClass, boolean>): boolean =>
  !entry.plotted || classes[entry.typical!.kind!];

/** Text in der Spalte „Typische Leistung", wenn es keinen Punkt gibt */
export function missingPowerText(entry: Entry): string {
  if (entry.app.nearField) return 'Nahfeld, nicht vergleichbar';
  if (entry.typical) return 'nur Eingangsleistung';
  return entry.max ? 'nur Höchstwert' : 'kein typischer Wert';
}

export type SortKey = 'name' | 'frequency' | 'typical' | 'max' | 'category' | 'review';
export interface Sorting {
  key: SortKey;
  descending: boolean;
}

/** Erste Sortierrichtung einer Spalte: Leistung und Prüfung beginnen oben mit dem Größten. */
export const startsDescending = (key: SortKey): boolean =>
  key === 'typical' || key === 'max' || key === 'review';

const KIND_ORDER: PowerReading['kind'][] = ['radiated', 'transmitter', null];

const byText = (a: string, b: string) => a.localeCompare(b, 'de', { numeric: true });

/**
 * Sortiert die Liste. Leistung zuerst nach Art, dann nach Wert, denn beide Arten sind
 * nicht vergleichbar. Einträge ohne Wert stehen immer am Ende.
 */
export function sortEntries(entries: readonly Entry[], { key, descending }: Sorting): Entry[] {
  const sign = descending ? -1 : 1;
  const comparePower = (a: Entry, b: Entry, field: 'typical' | 'max'): number => {
    const read = (entry: Entry) =>
      field === 'typical' && !entry.plotted ? undefined : entry[field];
    const [p, q] = [read(a), read(b)];
    if (!p || !q) return Number(!p) - Number(!q);
    if (p.kind !== q.kind) return KIND_ORDER.indexOf(p.kind) - KIND_ORDER.indexOf(q.kind);
    return sign * (p.watt - q.watt);
  };
  const compare: Record<SortKey, (a: Entry, b: Entry) => number> = {
    name: (a, b) => sign * byText(a.name, b.name),
    frequency: (a, b) => sign * (a.from - b.from),
    typical: (a, b) => comparePower(a, b, 'typical'),
    max: (a, b) => comparePower(a, b, 'max'),
    category: (a, b) => sign * byText(a.categoryName, b.categoryName),
    review: (a, b) => sign * (Number(Boolean(a.review)) - Number(Boolean(b.review)))
  };
  return [...entries].sort((a, b) => compare[key](a, b) || a.from - b.from);
}

/** Bandzuordnung nach ITU und IEEE; ein breiter Eintrag kann mehrere Bänder berühren. */
export function bandNames({ from, to }: Entry): { itu: string[]; ieee: string[] } {
  const touched = (bands: readonly { name: string; minHz: number; maxHz: number }[]) =>
    bands.filter((band) => to > band.minHz && from < band.maxHz).map((band) => band.name);
  return { itu: touched(ITU_BANDS), ieee: touched(IEEE_BANDS) };
}

export const centerHz = ({ from, to }: Entry): number => (from + to) / 2;

/** Senkrechte Achse in Watt: 1 mW bis 10 MW, weiter nur, wenn ein Eintrag es braucht */
export const POWER_DOMAIN: Domain = (() => {
  const watts = ENTRIES.filter((entry) => entry.plotted).map((entry) => entry.typical!.watt);
  return [
    10 ** Math.floor(Math.log10(Math.min(1e-3, ...watts))),
    10 ** Math.ceil(Math.log10(Math.max(1e7, ...watts)))
  ];
})();
