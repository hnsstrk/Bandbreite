/**
 * Rechenmodell des Widgets „Linear oder logarithmisch" im Kapitel
 * „Dezibel und Pegel". Prüft die Kernaussage 10·log(A·B) = 10·log A + 10·log B
 * und die Achsenlagen.
 *
 * Referenz: IEC 60027-3 (Dezibel als logarithmische Verhältnisgröße).
 */
import { describe, it, expect } from 'vitest';
import {
  DECIBEL_RULES,
  FACTOR_LIMITS,
  animatedFactor,
  combineFactors,
  dbAxisDomain,
  linearAxisMax
} from '$lib/components/widgets/LogLinearModel';

describe('LogLinearModel: aus Multiplikation wird Addition', () => {
  it('rechnet Faktor 100 mal Faktor 1000 zu 50 dB', () => {
    const pair = combineFactors(100, 1000);
    expect(pair.product).toBe(100_000);
    expect(pair.dbA).toBeCloseTo(20, 9);
    expect(pair.dbB).toBeCloseTo(30, 9);
    expect(pair.dbProduct).toBeCloseTo(50, 9);
    expect(pair.dbA + pair.dbB).toBeCloseTo(pair.dbProduct, 9);
  });

  it('erfüllt die Summenregel für beliebige Faktoren', () => {
    for (const [a, b] of [
      [2, 2],
      [3.16, 31.6],
      [1, 1000],
      [7.5, 640]
    ]) {
      const pair = combineFactors(a, b);
      expect(pair.dbA + pair.dbB, `${a}·${b}`).toBeCloseTo(pair.dbProduct, 9);
    }
    expect(combineFactors(2, 1).dbA).toBeCloseTo(3.0103, 4);
  });

  it('drückt kleine Faktoren auf der linearen Achse an den Rand', () => {
    const pair = combineFactors(100, 1000);
    expect(pair.a / linearAxisMax(pair)).toBeCloseTo(0.001, 9);
    // Auf der Dezibel-Achse liegt derselbe Faktor bei 40 % der Länge.
    const [min, max] = dbAxisDomain(pair);
    expect((pair.dbA - min) / (max - min)).toBeCloseTo(0.4, 9);
  });

  it('hält die 1 und beide Schritte auf der linearen Achse', () => {
    expect(linearAxisMax(combineFactors(0.1, 0.1))).toBe(1);
    expect(linearAxisMax(combineFactors(1000, 0.1))).toBe(1000);
    expect(linearAxisMax(combineFactors(2, 5))).toBe(10);
  });

  it('erweitert die Dezibel-Achse auf volle 10 dB, 0 dB eingeschlossen', () => {
    expect(dbAxisDomain(combineFactors(100, 1000))).toEqual([0, 50]);
    expect(dbAxisDomain(combineFactors(1, 1))).toEqual([0, 10]);
    expect(dbAxisDomain(combineFactors(2, 1))).toEqual([0, 10]);
    expect(dbAxisDomain(combineFactors(0.01, 0.5))).toEqual([-30, 0]);
    expect(dbAxisDomain(combineFactors(100, 1e-4))).toEqual([-20, 20]);
  });

  it('führt den Marker in zwei gleich langen Dezibel-Schritten', () => {
    const pair = combineFactors(100, 1000);
    const start = animatedFactor(0, pair);
    const middle = animatedFactor(0.5, pair);
    const end = animatedFactor(1, pair);
    expect(start.db).toBeCloseTo(0, 9);
    expect(start.value).toBeCloseTo(1, 9);
    expect(middle.db).toBeCloseTo(pair.dbA, 9);
    expect(middle.value).toBeCloseTo(pair.a, 6);
    expect(end.db).toBeCloseTo(pair.dbProduct, 9);
    expect(end.value).toBeCloseTo(pair.product, 3);
    expect(start.step).toBe(1);
    expect(end.step).toBe(2);
    // Außerhalb von 0 … 1 wird geklemmt.
    expect(animatedFactor(-1, pair).db).toBeCloseTo(0, 9);
    expect(animatedFactor(2, pair).db).toBeCloseTo(pair.dbProduct, 9);
  });

  it('nennt sinnvolle Reglergrenzen', () => {
    // −40 bis +40 dB: der Bereich des früheren Verhältnisreglers
    expect(10 * Math.log10(FACTOR_LIMITS.a.min)).toBeCloseTo(-40, 9);
    expect(10 * Math.log10(FACTOR_LIMITS.a.max)).toBeCloseTo(40, 9);
    for (const rule of DECIBEL_RULES) {
      expect(10 ** (rule.db / 10)).toBeGreaterThan(FACTOR_LIMITS.a.min);
      expect(10 ** (rule.db / 10)).toBeLessThan(FACTOR_LIMITS.a.max);
    }
    expect(FACTOR_LIMITS.b.default).toBeLessThanOrEqual(FACTOR_LIMITS.b.max);
  });
});
