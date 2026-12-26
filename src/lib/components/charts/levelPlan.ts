/**
 * Pegelplan: der Pegel nach jeder Stufe vom Sender bis zum Empfänger.
 *
 * Dasselbe Modell trägt die Streckenbilanz des Link-Budgets und die frei
 * einstellbare Kette des Dezibel-Rechners.
 */

import type { LinkBudgetData } from '$lib/components/calculators/linkBudget.svelte';
import { accumulateChain, type ChainStage } from '$lib/utils/decibel';
import { formatFixed } from '$lib/utils/formatting';

export interface LevelStep {
  id: string;
  name: string;
  /** Kurzer Name für enge Spalten */
  short?: string;
  /** Abschnitt des Signalwegs; gleiche Nachbarn werden zusammengefasst */
  group?: string;
  /** Änderung in dB; `null` bei der ersten Stufe */
  db: number | null;
  /** Pegel nach der Stufe in dBm */
  level: number;
  /** Zusatz neben dem Pegel, z. B. „EIRP" */
  note?: string;
}

/** Zusammenhängende Stufen eines Abschnitts: von `from` bis vor `to` */
export interface LevelGroup {
  name: string;
  from: number;
  to: number;
}

/** Beiträge unter dieser Schwelle bekommen keine eigene Stufe. */
const NEGLIGIBLE_DB = 0.1;

/** Stufen einer Streckenbilanz, in der Reihenfolge des Signalwegs. */
export function linkLevelSteps(data: LinkBudgetData): LevelStep[] {
  const steps: LevelStep[] = [
    {
      id: 'tx-power',
      name: 'Sendeleistung',
      short: 'Leistung',
      group: 'Sender',
      db: null,
      level: data.txPowerDbm
    }
  ];
  const push = (id: string, group: string, name: string, db: number, note?: string) =>
    steps.push({ id, name, group, db, note, level: steps[steps.length - 1].level + db });

  push('tx-cable', 'Sender', 'Kabel', -data.txCableLossDb);
  push('tx-antenna', 'Sender', 'Antenne', data.txAntennaGainDbi, 'EIRP');
  push('fspl', 'Strecke', 'Freiraum', -data.fsplDb);
  if (data.atmosphericLossDb > NEGLIGIBLE_DB) {
    push('atmosphere', 'Strecke', 'Atmosphäre', -data.atmosphericLossDb);
  }
  if (data.miscLossDb > NEGLIGIBLE_DB) push('misc', 'Strecke', 'Sonstige', -data.miscLossDb);
  push('rx-antenna', 'Empfänger', 'Antenne', data.rxAntennaGainDbi);
  push('rx-cable', 'Empfänger', 'Kabel', -data.rxCableLossDb);
  // Enthält auch weggelassene Beiträge unter 0,1 dB.
  steps[steps.length - 1].level = data.receivedPowerDbm;
  return steps;
}

/** Stufe einer freien Kette; `step` nennt sie im Plan kürzer und mit Abschnitt. */
export interface PlannedStage extends ChainStage {
  step?: Pick<LevelStep, 'name' | 'short' | 'group'>;
}

/** Stufen einer freien Kette; die erste ist der Startpegel in dBm. */
export function chainLevelSteps(chain: readonly PlannedStage[]): LevelStep[] {
  return accumulateChain(chain).map(({ stage, levelDbm }, index) => ({
    id: stage.id,
    ...(stage.step ?? { name: stage.label }),
    db: index === 0 ? null : stage.db,
    level: levelDbm
  }));
}

/** Kleinster und größter Pegel, Schwellen eingeschlossen. */
export function levelDomain(
  steps: readonly LevelStep[],
  thresholds: readonly number[]
): [number, number] {
  const values = [...steps.map((step) => step.level), ...thresholds];
  if (values.length === 0) return [-100, 0];
  const min = Math.min(...values);
  const max = Math.max(...values);
  return max > min ? [min, max] : [min - 1, max + 1];
}

export function levelGroups(steps: readonly LevelStep[]): LevelGroup[] {
  const groups: LevelGroup[] = [];
  steps.forEach((step, index) => {
    const last = groups[groups.length - 1];
    if (last && last.name === (step.group ?? '')) last.to = index + 1;
    else groups.push({ name: step.group ?? '', from: index, to: index + 1 });
  });
  return groups.filter((group) => group.name !== '');
}

/** Zahl mit ausdrücklichem Vorzeichen; gerundet null bleibt ohne. */
export function signedDb(db: number, decimals = 1): string {
  const text = formatFixed(db, decimals);
  return Number(db.toFixed(decimals)) > 0 ? `+${text}` : text;
}

/** Schwellen, deren Linie einen Bereich in px kreuzt */
export function crosses(lines: readonly number[], from: number, to: number, pad = 2): boolean {
  return lines.some((line) => line > from - pad && line < to + pad);
}

/** Textalternative des Pegelplans */
export function describeLevels(
  steps: readonly LevelStep[],
  sensitivityDbm: number,
  fadeMarginDb = 0
): string {
  if (steps.length === 0) return 'Pegelplan ohne Stufen';
  const start = steps[0].level;
  const end = steps[steps.length - 1].level;
  const spare = end - sensitivityDbm - fadeMarginDb;
  return `Pegelplan vom Sender mit ${formatFixed(start, 1)} dBm bis zum Empfänger mit ${formatFixed(end, 1)} dBm. Empfindlichkeit ${formatFixed(sensitivityDbm, 1)} dBm, Reserve ${formatFixed(spare, 1)} dB. Einzelwerte in der Wertetabelle.`;
}
