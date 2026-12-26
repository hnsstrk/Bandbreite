/**
 * Rechenmodell des Widgets „Linear oder logarithmisch" (`LogLinearWidget`).
 *
 * Kernaussage des Kapitels: Auf der linearen Achse wird multipliziert, auf der
 * Dezibel-Achse addiert — `10·log₁₀(A·B) = 10·log₁₀(A) + 10·log₁₀(B)`. Das
 * Widget zeigt beide Achsen übereinander und lässt einen Marker dieselben zwei
 * Schritte auf beiden gehen.
 *
 * Die Umrechnung Verhältnis ↔ Dezibel kommt aus `$lib/utils/decibel.ts`
 * (`powerRatioToDb`); hier stehen nur Achsenlagen und der Vergleich zweier
 * Faktoren.
 *
 * Quelle: IEC 60027-3 (Bel und Dezibel als logarithmische Verhältnisgrößen).
 */

import { powerRatioToDb } from '$lib/utils/decibel';
import { clamp } from '$lib/utils/handlers';

/** Grenzen und Vorgabewerte der beiden Faktoren: −40 bis +40 dB. */
export const FACTOR_LIMITS = {
  a: { min: 1e-4, max: 1e4, default: 100 },
  b: { min: 1e-4, max: 1e4, default: 1000 }
} as const;

/** Merkregeln als Knöpfe; sie setzen den Faktor A. */
export const DECIBEL_RULES = [
  { db: 3, label: '+3 dB', hint: 'doppelte Leistung' },
  { db: 6, label: '+6 dB', hint: 'vierfache Leistung, doppelte Spannung' },
  { db: 10, label: '+10 dB', hint: 'zehnfache Leistung' },
  { db: 20, label: '+20 dB', hint: 'hundertfache Leistung' },
  { db: -3, label: '−3 dB', hint: 'halbe Leistung' },
  { db: -10, label: '−10 dB', hint: 'ein Zehntel der Leistung' }
] as const;

/** Zwei Faktoren, ihr Produkt und die zugehörigen Pegel. */
export interface FactorPair {
  a: number;
  b: number;
  /** A · B */
  product: number;
  /** 10·log₁₀(A) */
  dbA: number;
  /** 10·log₁₀(B) */
  dbB: number;
  /** 10·log₁₀(A·B) = dbA + dbB */
  dbProduct: number;
}

/** Faktoren, Produkt und Pegel in einem Satz. */
export function combineFactors(a: number, b: number): FactorPair {
  const product = a * b;
  const dbA = powerRatioToDb(a);
  const dbB = powerRatioToDb(b);
  return { a, b, product, dbA, dbB, dbProduct: powerRatioToDb(product) };
}

/** Ende der linearen Achse: der größte vorkommende Wert, mindestens die 1. */
export function linearAxisMax(pair: FactorPair): number {
  return Math.max(1, pair.a, pair.product);
}

/** Schrittweite, auf die die Dezibel-Achse gerundet wird */
const DB_AXIS_STEP = 10;

/**
 * Bereich der Dezibel-Achse: 0 dB und beide Schritte, auf volle 10 dB
 * erweitert. So bleibt die Achse beim Schieben der Regler ruhig.
 */
export function dbAxisDomain(pair: FactorPair): [number, number] {
  const min = Math.min(0, pair.dbA, pair.dbProduct);
  const max = Math.max(0, pair.dbA, pair.dbProduct);
  // Rundungsreste der Logarithmen sollen keine leere Dekade anhängen.
  const down = Math.floor(min / DB_AXIS_STEP + 1e-9) * DB_AXIS_STEP;
  // `+ 0` macht aus −0 eine 0.
  const up = Math.ceil(max / DB_AXIS_STEP - 1e-9) * DB_AXIS_STEP + 0;
  return up - down >= DB_AXIS_STEP ? [down, up] : [down, down + DB_AXIS_STEP];
}

/**
 * Zwei-Schritt-Animation: Phase 0 … 1 wird auf den zurückgelegten Faktor
 * abgebildet. In der ersten Hälfte wächst der Marker von 1 auf A, in der
 * zweiten von A auf A·B — auf der Dezibel-Achse sind beide Schritte gerade
 * Strecken, auf der linearen nicht.
 *
 * @param phase Fortschritt 0 … 1
 * @returns aktueller Faktor und der gerade laufende Schritt
 */
export function animatedFactor(
  phase: number,
  pair: FactorPair
): { value: number; step: 1 | 2; db: number } {
  const clamped = clamp(phase, 0, 1);
  if (clamped < 0.5) {
    const t = clamped * 2;
    const db = pair.dbA * t;
    return { value: 10 ** (db / 10), step: 1, db };
  }
  const t = (clamped - 0.5) * 2;
  const db = pair.dbA + pair.dbB * t;
  return { value: 10 ** (db / 10), step: 2, db };
}
