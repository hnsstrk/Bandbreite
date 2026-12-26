/** Anordnung des Spektrumdiagramms: Reihen im Ausschnitt und Treffer unter dem Zeiger. */
import { shortFrequency, shortLength } from '$lib/components/plot/format';
import { LANE_HEIGHT, type LaneLayout } from '$lib/components/plot/lanes';
import type { Domain } from '$lib/components/plot';
import { frequencyToWavelength } from '$lib/utils/calculations';
import {
  IEEE_ROW,
  ITU_ROW,
  MICROWAVES,
  NATO_ROW,
  PROPAGATION,
  RADIATION,
  SYSTEM_NAMES,
  photonEnergyText,
  rangeText,
  wholeBand,
  type RowKey,
  type SpectrumBand
} from './spectrumData';

export interface FigureRow {
  system: SpectrumBand['system'];
  label: string;
  y: number;
  height: number;
  bands: readonly SpectrumBand[];
}

const HEIGHTS = {
  wide: { radiation: 40, itu: 40, ieee: 32, nato: 32, gap: 6 },
  compact: { radiation: 34, itu: 34, ieee: 28, nato: 28, gap: 4 }
};
/** Linie und Wort der Ausbreitungsart unter der ITU-Reihe */
export const PROPAGATION_HEIGHT = 22;
const HEAD_GAP = 2;
const FOOT_GAP = 6;

export interface FigureRows {
  rows: FigureRow[];
  /** Oberkante der Ausbreitungszeile, falls sichtbar */
  propagationY: number | undefined;
  servicesY: number;
  /** Lage der Frequenzachse */
  bottom: number;
}

/** Stapelt die sichtbaren Reihen ab `top`; Reihen ohne Band im Ausschnitt entfallen. */
export function figureRows(
  top: number,
  shown: Domain,
  enabled: Record<RowKey, boolean>,
  compact: boolean,
  servicesHeight: number
): FigureRows {
  const size = compact ? HEIGHTS.compact : HEIGHTS.wide;
  const visible = (bands: readonly SpectrumBand[]) =>
    bands.some((band) => band.to > shown[0] && band.from < shown[1]);
  const rows: FigureRow[] = [];
  let y = top + HEAD_GAP;
  let propagationY: number | undefined;
  const add = (system: 'radiation' | 'itu' | 'ieee' | 'nato', bands: readonly SpectrumBand[]) => {
    if (!visible(bands)) return;
    const label = system === 'radiation' && compact ? 'EM' : SYSTEM_NAMES[system];
    rows.push({ system, label, y, height: size[system], bands });
    y += size[system] + size.gap;
  };

  // Unter 300 GHz ist alles Radiowelle; das sagt schon die Übersicht.
  if (shown[1] > MICROWAVES.to * 1.01) add('radiation', RADIATION);
  if (enabled.itu && visible(ITU_ROW)) {
    add('itu', ITU_ROW);
    propagationY = y - size.gap + 3;
    y = propagationY + PROPAGATION_HEIGHT + size.gap;
  }
  if (enabled.ieee) add('ieee', IEEE_ROW);
  if (enabled.nato) add('nato', NATO_ROW);
  const servicesY = y + 2;
  const end = servicesHeight > 0 ? servicesY + servicesHeight : y;
  return { rows, propagationY, servicesY, bottom: end + FOOT_GAP };
}

export interface Hit {
  band: SpectrumBand;
  /** Der Zeiger steht auf einem Dienst, evtl. nur auf dessen Namen */
  service: boolean;
}

/** Balken sind oft nur wenige Pixel breit; so weit daneben zählt noch. */
const BAR_SLACK = 3;

/** Band oder Dienst an einer Stelle des Ausschnitts */
export function hitAt(
  point: { x: number; y: number },
  hz: number,
  figure: FigureRows,
  lanes: LaneLayout,
  services: readonly SpectrumBand[],
  nameWidth: (name: string) => number
): Hit | null {
  const row = figure.rows.find(({ y, height }) => point.y >= y && point.y < y + height);
  const band = row?.bands.find(({ from, to }) => hz >= from && hz < to);
  if (band) return { band, service: false };
  const lane = Math.floor((point.y - figure.servicesY) / LANE_HEIGHT);
  const bar = lanes.bars.find(({ item, lane: own, x0, x1, labelX = x0 }) => {
    const nameEnd = labelX === x0 ? x1 : labelX + nameWidth(item.name);
    const start = Math.min(x0, labelX) - BAR_SLACK;
    return own === lane && point.x >= start && point.x <= Math.max(x1, nameEnd) + BAR_SLACK;
  });
  const service = bar && services.find(({ id }) => id === bar.item.id);
  return service ? { band: service, service: true } : null;
}

/** Überschrift und Zeilen des Hinweises am Zeiger */
export function hintFor(hit: Hit | null, hz: number): { title: string; lines: string[] } {
  const here = `${shortFrequency(hz)} · ${shortLength(frequencyToWavelength(hz))}`;
  if (!hit) return { title: here, lines: [] };
  const band = wholeBand(hit.band);
  const plain = band.system === 'radiation' || band.system === 'service';
  const lines = [rangeText(band.from, band.to)];
  if (band.propagation) lines.push(PROPAGATION[band.propagation].name);
  if (band.system === 'radiation' && band.from >= MICROWAVES.to) {
    lines.push(`Photonenenergie ${photonEnergyText(band.from)} bis ${photonEnergyText(band.to)}`);
  }
  if (band.caution) lines.push(band.caution);
  lines.push(`Zeiger: ${here}`);
  return { title: plain ? band.title : `${SYSTEM_NAMES[band.system]} ${band.title}`, lines };
}
