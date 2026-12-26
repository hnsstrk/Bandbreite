/**
 * Bereiche, Vorgaben und Richtdiagramm des Antennengewinn-Rechners.
 *
 * Gerechnet wird nicht hier: Gewinn, Öffnungswinkel, Wirkfläche, Fernfeld und
 * die Umkehrung stehen in `$lib/utils/antennaMath` bzw. `$lib/data/antennas`.
 */

import { FREQUENCY_UNITS } from '$lib/data/units';
import { circularAperturePattern, fieldToDb } from '$lib/utils/antennaMath';
import type { ParamSpecs } from '$lib/utils/urlState.svelte';
import type { PresetChip } from './presetChipsLogic.svelte';

/** Spiegeldurchmesser: 5 cm bis 100 m, logarithmisch. */
export const DIAMETER_MIN_M = 0.05;
export const DIAMETER_MAX_M = 100;

/** Frequenzbereich: 100 MHz bis 100 GHz, logarithmisch. */
export const GAIN_FREQUENCY_MIN_HZ = 100e6;
export const GAIN_FREQUENCY_MAX_HZ = 100e9;

/**
 * Flächenwirkungsgrad: unter 30 % liegen nur sehr schlecht ausgeleuchtete
 * Spiegel, über 80 % kommt kein realer Erreger.
 * Quelle: Balanis, Antenna Theory, Kap. 15 (Aperturwirkungsgrad)
 */
export const EFFICIENCY_MIN = 0.3;
export const EFFICIENCY_MAX = 0.8;

/** Gewinnbereich der Umkehrrechnung in dBi. */
export const TARGET_GAIN_MIN_DBI = 10;
export const TARGET_GAIN_MAX_DBI = 80;

/** Einheiten der Durchmessereingabe (Meter und Zentimeter). */
export const DIAMETER_UNITS = [
  { id: 'm', symbol: 'm', factor: 1 },
  { id: 'cm', symbol: 'cm', factor: 0.01 }
];

/** Frequenzeinheiten ohne Hz und THz — dazwischen liegt der Nutzbereich. */
export const GAIN_FREQUENCY_UNITS = FREQUENCY_UNITS.filter(
  (unit) => unit.id !== 'Hz' && unit.id !== 'THz'
);

export const ANTENNA_GAIN_PARAMS = {
  d: { default: 0.6, min: DIAMETER_MIN_M, max: DIAMETER_MAX_M },
  f: { default: 11e9, min: GAIN_FREQUENCY_MIN_HZ, max: GAIN_FREQUENCY_MAX_HZ },
  eta: { default: 0.6, min: EFFICIENCY_MIN, max: EFFICIENCY_MAX },
  g: { default: 40, min: TARGET_GAIN_MIN_DBI, max: TARGET_GAIN_MAX_DBI }
} satisfies ParamSpecs;

/** Eine vollständige Antennenkonfiguration als Preset. */
export interface AntennaPreset extends PresetChip {
  /** Spiegeldurchmesser in Metern */
  diameterM: number;
  /** Betriebsfrequenz in Hertz */
  frequencyHz: number;
  /** Flächenwirkungsgrad (0 bis 1) */
  efficiency: number;
}

/**
 * Vier reale Spiegel vom Fernsehempfang bis zur Raumfahrt.
 *
 * Wirkungsgrade sind typische Werte der Bauart:
 * - Offset-Sat-Spiegel und Cassegrain-Anlagen 0,6 … 0,7
 * - Gitterreflektoren büßen durch das Gitter Fläche ein (≈ 0,5)
 * Quellen: Balanis, Antenna Theory, Kap. 15; MPIfR Effelsberg (technische
 * Daten des 100-m-Teleskops); NASA DSN Telecommunications Link Design
 * Handbook 810-005, Modul 104 (70-m-Antennen, X-Band).
 */
export const ANTENNA_PRESETS: AntennaPreset[] = [
  {
    id: 'sat',
    label: 'Sat-Schüssel 60 cm',
    value: 0.6,
    hint: '11 GHz, Offset-Spiegel für den Fernsehempfang',
    diameterM: 0.6,
    frequencyHz: 11e9,
    efficiency: 0.6
  },
  {
    id: 'wlan-gitter',
    label: 'WLAN-Gitter 60 cm',
    value: 0.6,
    hint: '2,4 GHz, Gitterreflektor mit geringerem Wirkungsgrad',
    diameterM: 0.6,
    frequencyHz: 2.4e9,
    efficiency: 0.5
  },
  {
    id: 'effelsberg',
    label: 'Effelsberg 100 m',
    value: 100,
    hint: '1,4 GHz, Radioteleskop des MPIfR',
    diameterM: 100,
    frequencyHz: 1.4e9,
    efficiency: 0.5
  },
  {
    id: 'dsn',
    label: 'DSN 70 m',
    value: 70,
    hint: '8,4 GHz, Deep Space Network der NASA',
    diameterM: 70,
    frequencyHz: 8.4e9,
    efficiency: 0.7
  }
];

/** Frequenz-Presets der Eingabe (Werte in Hertz). */
export const GAIN_FREQUENCY_PRESETS = [
  { id: '1-4ghz', label: '1,4 GHz', value: 1.4e9, hint: 'Wasserstofflinie, Radioastronomie' },
  { id: '2-4ghz', label: '2,4 GHz', value: 2.4e9, hint: 'WLAN und ISM' },
  { id: '5-8ghz', label: '5,8 GHz', value: 5.8e9, hint: 'WLAN 5 und Richtfunk' },
  { id: '8-4ghz', label: '8,4 GHz', value: 8.4e9, hint: 'X-Band, Raumfahrt' },
  { id: '11ghz', label: '11 GHz', value: 11e9, hint: 'Ku-Band, Satellitenfernsehen' },
  { id: '24ghz', label: '24 GHz', value: 24e9, hint: 'K-Band, Richtfunk' }
];

/** Der gezeichnete Winkelbereich reicht so viele Halbwertsbreiten nach jeder Seite. */
const SPAN_IN_BEAMWIDTHS = 5;
/** Das Modell der Kreisapertur gilt nur vor dem Spiegel. */
const FRONT_DEG = 90;
/** Nullstellen reichen bis hierher; das Diagramm schneidet darüber ab. */
const NULL_FLOOR_DB = -80;
/** Eine gerade Zahl von Schritten trifft die Hauptrichtung genau. */
const PATTERN_STEPS = 720;

export interface GainPattern {
  /** Gezeichneter Bereich in Grad nach jeder Seite der Hauptrichtung */
  halfSpanDeg: number;
  /** Gewinn in dBi über dem Winkel gegen die Hauptrichtung */
  points: { deg: number; gainDbi: number }[];
}

/**
 * Richtdiagramm des Spiegels als Gewinn über dem Winkel. Schmale Keulen füllen
 * denselben Anteil der Zeichenfläche wie breite, weil der Bereich mit der
 * Halbwertsbreite wächst.
 */
export function gainPattern(gainDbi: number, beamwidthDeg: number): GainPattern {
  const width = Math.min(beamwidthDeg, 2 * FRONT_DEG);
  const halfSpanDeg = Math.min(FRONT_DEG, width * SPAN_IN_BEAMWIDTHS);
  const points = Array.from({ length: PATTERN_STEPS + 1 }, (_, i) => {
    const deg = halfSpanDeg * ((2 * i) / PATTERN_STEPS - 1);
    return {
      deg,
      gainDbi: gainDbi + fieldToDb(circularAperturePattern(deg, width), NULL_FLOOR_DB)
    };
  });
  return { halfSpanDeg, points };
}
