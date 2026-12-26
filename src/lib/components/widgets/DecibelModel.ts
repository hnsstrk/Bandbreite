/**
 * Standardkette der Pegelkette (`DecibelPlayground`). Die Merkregeln und das
 * Verhältnis stehen im Widget „Linear oder logarithmisch" (`LogLinearModel.ts`).
 *
 * Gerechnet wird nicht hier: Umrechnung dB ↔ Faktor, die Merkregel-Tabelle
 * und die Kettensumme stehen in `$lib/utils/decibel` und werden von diesem
 * Modul nur weitergereicht — derselbe Rechenkern trägt den Pegelrechner
 * unter `/rechner/dezibel/`.
 */
import {
  accumulateChain,
  buildDecibelTable,
  chainTotalDbm,
  dbToPowerRatio,
  dbToVoltageRatio,
  powerRatioToDb,
  voltageRatioToDb,
  DECIBEL_TABLE_STEPS,
  type ChainPoint,
  type DecibelTableRow
} from '$lib/utils/decibel';
import type { PlannedStage } from '$lib/components/charts/levelPlan';

export {
  accumulateChain,
  buildDecibelTable,
  chainTotalDbm,
  dbToPowerRatio,
  dbToVoltageRatio,
  powerRatioToDb,
  voltageRatioToDb,
  DECIBEL_TABLE_STEPS
};
export type { ChainPoint, DecibelTableRow };

/** Typische Empfängerempfindlichkeit als Referenzlinie der Kettenrechnung in dBm */
export const TYPICAL_RX_SENSITIVITY_DBM = -90;

/** Eine Stufe der Kette mit den Grenzen ihres Reglers. */
export interface ChainStage extends PlannedStage {
  /** Einheit des Werts: Pegel in dBm, Antennengewinn in dBi, sonst dB */
  unit: 'dBm' | 'dB' | 'dBi';
  min: number;
  max: number;
}

/** Standardkette: Sender → Kabel → Antenne → Strecke → Antenne → Empfänger */
export const DEFAULT_CHAIN: ChainStage[] = [
  {
    id: 'tx',
    label: 'Sendeleistung',
    unit: 'dBm',
    db: 20,
    min: -10,
    max: 40,
    step: { name: 'Sendeleistung', short: 'Leistung', group: 'Sender' }
  },
  {
    id: 'cable',
    label: 'Kabelverlust',
    unit: 'dB',
    db: -3,
    min: -20,
    max: 0,
    step: { name: 'Kabel', group: 'Sender' }
  },
  {
    id: 'txAntenna',
    label: 'Sendeantenne',
    unit: 'dBi',
    db: 12,
    min: 0,
    max: 40,
    step: { name: 'Antenne', group: 'Sender' }
  },
  {
    id: 'path',
    label: 'Freiraumdämpfung',
    unit: 'dB',
    db: -100,
    min: -160,
    max: -40,
    step: { name: 'Dämpfung', group: 'Strecke' }
  },
  {
    id: 'rxAntenna',
    label: 'Empfangsantenne',
    unit: 'dBi',
    db: 12,
    min: 0,
    max: 40,
    step: { name: 'Antenne', group: 'Empfänger' }
  }
];
