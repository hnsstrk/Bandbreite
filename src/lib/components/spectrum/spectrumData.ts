/**
 * Reihen und Bereiche des Spektrums: was im Übersichtsstreifen, im Ausschnitt, in der
 * Ablesung und in der Bandtafel steht. Reine Funktionen ohne DOM.
 */
import type { Band, Domain, LaneItem } from '$lib/components/plot';
import { shortFrequency, shortFrequencyRange, shortNumber } from '$lib/components/plot/format';
import { EXTENDED_EM_BANDS } from '$lib/components/spectrumBands';
import { photonEnergyEv } from '$lib/components/widgets/EmWaveModel';
import {
  CIVILIAN_BANDS,
  EM_BANDS,
  IEEE_BANDS,
  ITU_BANDS,
  NATO_BANDS,
  type PropagationMode
} from '$lib/data/bands';
import { IEEE_FREQUENCY_BANDS, ITU_FREQUENCY_BANDS } from '$lib/data/frequencyBands';
import { SPECTRUM_MAX_GAMMA_HZ, SPECTRUM_MIN_HZ } from '$lib/data/spectrum';

export const FULL_DOMAIN: Domain = [SPECTRUM_MIN_HZ, SPECTRUM_MAX_GAMMA_HZ];

/** Einteilung, aus der ein Band stammt */
export type BandSystem = 'radiation' | 'itu' | 'ieee' | 'nato' | 'service';

/** Reihen, die sich im Ausschnitt abschalten lassen */
export type RowKey = Exclude<BandSystem, 'radiation'>;

export const SYSTEM_NAMES: Record<BandSystem, string> = {
  radiation: 'Strahlung',
  itu: 'ITU',
  ieee: 'IEEE',
  nato: 'NATO',
  service: 'Dienst'
};

export interface SpectrumBand extends Band {
  system: BandSystem;
  /** Name in Überschriften und Tabellen, z. B. „X-Band" oder „VHF · Ultrakurzwelle" */
  title: string;
  propagation?: PropagationMode;
  /** Einschränkung zu den Bandgrenzen */
  caution?: string;
}

// ============================================================================
// Strahlungsarten
// ============================================================================

const MICROWAVE_ID = 'em-microwave';
export const LIGHT_ID = 'em-visible';
export const OVERLAP_ID = 'em-xray-or-gamma';

/**
 * Unteres Ende des Bereichs, in dem Röntgen- und Gammastrahlung dieselben Frequenzen
 * haben. Das obere Ende ist die formale Grenze 1 pm aus ISO 21348.
 * Annahme: 30 EHz (10 pm, 124 keV) als runder Beginn; kein Normwert.
 */
const OVERLAP_FROM_HZ = 3e19;

const SHORT_NAMES: Record<string, string> = {
  'em-xray': 'Röntgen',
  'em-gamma': 'Gamma',
  'em-infrared-mid': 'Mittleres IR',
  'em-infrared-near': 'Nahes IR',
  'em-xray-soft': 'Röntgen weich',
  'em-xray-hard': 'Röntgen hart'
};

interface SourceBand {
  id: string;
  nameDE: string;
  minHz: number;
  maxHz: number;
}

function radiationBand(source: SourceBand): SpectrumBand {
  return {
    id: source.id,
    system: 'radiation',
    name: SHORT_NAMES[source.id] ?? source.nameDE,
    title: source.nameDE,
    from: source.minHz,
    to: Math.min(source.maxHz, SPECTRUM_MAX_GAMMA_HZ)
  };
}

/** Teilt das Röntgenband dort, wo die Überlappung mit Gamma beginnt. */
function splitOverlap(band: SpectrumBand): SpectrumBand[] {
  if (band.from >= OVERLAP_FROM_HZ || band.to <= OVERLAP_FROM_HZ) return [band];
  const name = 'Röntgen oder Gamma';
  return [
    { ...band, to: OVERLAP_FROM_HZ },
    { ...band, id: OVERLAP_ID, name, title: name, from: OVERLAP_FROM_HZ }
  ];
}

const coarse = EM_BANDS.map(radiationBand);

/** Strahlungsarten der Übersicht, ohne Lücke und ohne Überlappung */
export const REGIONS: SpectrumBand[] = coarse
  .filter((band) => band.id !== MICROWAVE_ID)
  .flatMap(splitOverlap);

/** Mikrowellen sind ein Teil der Radiowellen und stehen als Klammer darin. */
export const MICROWAVES: SpectrumBand = coarse.find((band) => band.id === MICROWAVE_ID)!;

const RADIO_ID = 'em-radio';

/**
 * Feine Einteilung der Reihe „Strahlung" im Ausschnitt. Die Zelle der Radiowellen endet an
 * den Mikrowellen, damit sich keine überdecken; `extent` nennt ihren ganzen Bereich.
 */
export const RADIATION: SpectrumBand[] = EXTENDED_EM_BANDS.map(radiationBand)
  .map((band) =>
    band.id === RADIO_ID
      ? { ...band, to: MICROWAVES.from, extent: [band.from, band.to] as const }
      : band
  )
  .flatMap(splitOverlap);

// ============================================================================
// Funkbänder
// ============================================================================

/** „bis 250 MHz" statt „0 Hz – 250 MHz" */
export function rangeText(from: number, to: number, digits = 4): string {
  return from > 0 ? shortFrequencyRange(from, to, digits) : `bis ${shortFrequency(to, digits)}`;
}

/** Deutscher Name aus der Klammer: „VHF (Ultrakurzwelle)" → „Ultrakurzwelle" */
const waveName = (id: string): string =>
  ITU_FREQUENCY_BANDS.find((band) => band.id === id)?.nameDE.match(/\((.+)\)/)?.[1] ?? '';

export const ITU_ROW: SpectrumBand[] = ITU_BANDS.map((band) => ({
  id: band.id,
  system: 'itu',
  name: band.name,
  title: `${band.name} · ${waveName(band.id)}`,
  from: band.minHz,
  to: band.maxHz,
  detail: [waveName(band.id), rangeText(band.minHz, band.maxHz)],
  propagation: band.propagation
}));

/** Millimeterwellen (110 bis 300 GHz) stehen nur in der ausführlichen Bandliste. */
const millimeter = IEEE_FREQUENCY_BANDS.filter((band) => band.id === 'ieee-mm').map((band) => ({
  id: band.id,
  name: 'mm',
  minHz: band.frequencyHz.min,
  maxHz: band.frequencyHz.max
}));

export const IEEE_ROW: SpectrumBand[] = [...IEEE_BANDS, ...millimeter].map((band) => ({
  id: band.id,
  system: 'ieee',
  name: band.name,
  title: band.name === 'mm' ? 'mm · Millimeterwellen' : band.name,
  from: band.minHz,
  to: band.maxHz,
  detail: rangeText(band.minHz, band.maxHz)
}));

/** N und O stehen nur in Sekundärtabellen, siehe `NATO_BANDS` in `data/bands.ts`. */
const UNOFFICIAL_NATO = ['nato-n', 'nato-o'];

export const NATO_ROW: SpectrumBand[] = NATO_BANDS.map((band) => ({
  id: band.id,
  system: 'nato',
  name: band.name,
  title: band.name,
  from: band.minHz,
  to: band.maxHz,
  detail: rangeText(band.minHz, band.maxHz),
  caution: UNOFFICIAL_NATO.includes(band.id) ? 'Grenzen nicht amtlich gesichert' : undefined
}));

/** Kürzt Klammerzusätze, die der Balken im Diagramm selbst zeigt; Regionen bleiben unterscheidbar. */
const serviceName = (name: string): string =>
  name.replace(/\s*\((?![^)]*Region|EU)[^)]*\)/g, '').replace('-Navigationsradar', '-Radar');

export const SERVICES: (SpectrumBand & LaneItem)[] = CIVILIAN_BANDS.map((band) => ({
  id: band.id,
  system: 'service',
  name: serviceName(band.nameDE),
  title: band.nameDE,
  from: band.minHz,
  to: band.maxHz,
  detail: undefined
}));

// ============================================================================
// Ausschnitte
// ============================================================================

export interface WindowPreset {
  id: string;
  label: string;
  window: Domain;
}

export const WINDOW_PRESETS: readonly WindowPreset[] = [
  { id: 'lang-kurz', label: 'Lang- und Kurzwelle', window: [30e3, 30e6] },
  { id: 'funk', label: 'Kurzwelle bis Millimeterwelle', window: [3e6, 300e9] },
  { id: 'mikrowellen', label: 'Mikrowellen', window: [300e6, 300e9] },
  { id: 'licht', label: 'Licht', window: [3e12, 3e15] },
  { id: 'roentgen-gamma', label: 'Röntgen und Gamma', window: [3e15, SPECTRUM_MAX_GAMMA_HZ] }
];

export const START_PRESET = WINDOW_PRESETS[1];

// ============================================================================
// Ausbreitung
// ============================================================================

export const PROPAGATION: Record<
  PropagationMode,
  { name: string; short: string; colors: [string, string] }
> = {
  groundWave: {
    name: 'Bodenwelle',
    short: 'Bodenwelle',
    colors: ['var(--color-ground-wave)', 'var(--color-ground-wave)']
  },
  mixed: {
    name: 'Boden- und Raumwelle',
    short: 'gemischt',
    colors: ['var(--color-ground-wave)', 'var(--color-sky-wave)']
  },
  skyWave: {
    name: 'Raumwelle',
    short: 'Raumwelle',
    colors: ['var(--color-sky-wave)', 'var(--color-sky-wave)']
  },
  lineOfSight: {
    name: 'Sichtverbindung',
    short: 'Sicht',
    colors: ['var(--color-line-of-sight)', 'var(--color-line-of-sight)']
  }
};

export interface PropagationSpan {
  mode: PropagationMode;
  from: number;
  to: number;
}

/** Ausbreitungsart je ITU-Band; gleiche Nachbarn bilden einen Abschnitt. */
export const PROPAGATION_SPANS: PropagationSpan[] = ITU_ROW.reduce<PropagationSpan[]>(
  (spans, band) => {
    const last = spans.at(-1);
    const mode = band.propagation!;
    if (last?.mode === mode) last.to = band.to;
    else spans.push({ mode, from: band.from, to: band.to });
    return spans;
  },
  []
);

// ============================================================================
// Nachschlagen
// ============================================================================

/** Bänder grenzen aneinander: Die Grenze gehört zum oberen, nur das Ende der Reihe zum letzten. */
function bandAt(row: readonly SpectrumBand[], hz: number): SpectrumBand | undefined {
  const last = row[row.length - 1];
  return row.find((band) => hz >= band.from && hz < band.to) ?? (hz === last.to ? last : undefined);
}

export interface BandsAt {
  radiation: SpectrumBand | undefined;
  itu: SpectrumBand | undefined;
  ieee: SpectrumBand | undefined;
  nato: SpectrumBand | undefined;
  services: SpectrumBand[];
}

export function bandsAt(hz: number): BandsAt {
  return {
    radiation: bandAt(RADIATION, hz),
    itu: bandAt(ITU_ROW, hz),
    ieee: bandAt(IEEE_ROW, hz),
    nato: bandAt(NATO_ROW, hz),
    services: SERVICES.filter((service) => hz >= service.from && hz <= service.to)
  };
}

/** Band mit seinen wahren Grenzen, auch wenn seine Zelle nur einen Teil zeigt */
export function wholeBand(band: SpectrumBand): SpectrumBand {
  const { extent } = band;
  return extent ? { ...band, from: extent[0], to: extent[1] } : band;
}

/** Alle Bänder an einer Frequenz als Zeilen der Bandtafel. Mikrowellen sind auch Radiowellen. */
export function bandList(hz: number): SpectrumBand[] {
  const { radiation, itu, ieee, nato, services } = bandsAt(hz);
  const radio = RADIATION.find((band) => band.id === RADIO_ID);
  const outer = radiation?.id === MICROWAVE_ID ? radio : undefined;
  return [ieee, itu, nato, radiation, outer, ...services]
    .filter((band) => band !== undefined)
    .map(wholeBand);
}

export interface BandChoice {
  system: BandSystem;
  id: string;
}

/**
 * Band, um das es in Bandtafel und Anwendungsliste geht: das gewählte, sonst das Band
 * derselben Einteilung, sonst IEEE vor ITU vor NATO vor der Strahlungsart.
 */
export function mainBand(hz: number, choice: BandChoice | null): SpectrumBand | undefined {
  const list = bandList(hz);
  const same =
    choice && choice.system !== 'service' && list.find((band) => band.system === choice.system);
  return (
    list.find((band) => band.id === choice?.id) ??
    (same || undefined) ??
    (['ieee', 'itu', 'nato', 'radiation'] as const)
      .map((system) => list.find((band) => band.system === system))
      .find((band) => band !== undefined)
  );
}

/** Überschrift der Bandtafel: „X-Band", „NATO-Band J", „Fernes Infrarot" */
export function bandHeading(band: SpectrumBand): string {
  if (band.system === 'radiation' || band.system === 'service') return band.title;
  if (band.system === 'nato') return `NATO-Band ${band.name}`;
  return band.name === 'mm' ? 'Millimeterwellen' : `${band.name}-Band`;
}

// ============================================================================
// Photonenenergie
// ============================================================================

const EV_PREFIXES = [
  [1e6, 'MeV'],
  [1e3, 'keV'],
  [1, 'eV'],
  [1e-3, 'meV'],
  [1e-6, 'µeV'],
  [1e-9, 'neV'],
  [1e-12, 'peV']
] as const;

/** Photonenenergie E = h · f mit Vorsatz, z. B. „2,48 eV" */
export function photonEnergyText(hz: number): string {
  const ev = Number(photonEnergyEv(hz).toPrecision(3));
  const [factor, unit] =
    EV_PREFIXES.find(([limit]) => ev >= limit) ?? EV_PREFIXES[EV_PREFIXES.length - 1];
  return `${shortNumber(ev / factor)} ${unit}`;
}
