/**
 * Zusammenhängende Abschnitte eines Bandes im Belegungsplan über 24 Stunden.
 * Den Zustand selbst rechnet `AmateurBandOpeningsModel.ts`.
 */
import type { AmateurBand } from '$lib/data/amateurBands';
import { bandCenterMHz, frequencyStatus, type BandStatus } from './AmateurBandOpeningsModel';

export interface StatusRun {
  /** Beginn und Ende in Stunden */
  from: number;
  to: number;
  status: BandStatus;
}

/** Raster der Abtastung: 5 Minuten */
const STEP_H = 1 / 12;

/** Abschnitte gleichen Zustands von 0 bis 24 Uhr, bewertet in der Mitte jedes Rasters. */
export function statusRuns(band: AmateurBand, distanceKm: number): StatusRun[] {
  const centerMHz = bandCenterMHz(band);
  const runs: StatusRun[] = [];
  for (let i = 0; i < 24 / STEP_H; i++) {
    const status = frequencyStatus(centerMHz, (i + 0.5) * STEP_H, distanceKm);
    const last = runs.at(-1);
    if (last?.status === status) last.to = (i + 1) * STEP_H;
    else runs.push({ from: i * STEP_H, to: (i + 1) * STEP_H, status });
  }
  return runs;
}

/** Stunden, in denen das Band offen ist. */
export function openHours(runs: readonly StatusRun[]): number {
  return runs
    .filter((run) => run.status === 'offen')
    .reduce((sum, run) => sum + run.to - run.from, 0);
}
