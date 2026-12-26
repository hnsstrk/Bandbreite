/** Zeichenhilfen der Szenen und kleine Modelle: Pfade, stehende Welle, Kreisapertur, Dipolfußpunkt. */
import { describe, it, expect } from 'vitest';
import { arcPath, arrowPath, linePath } from '$lib/components/widgets/shapes';
import { standingWaveVoltage } from '$lib/components/widgets/swrModel';
import { feedShortLabel } from '$lib/components/widgets/DipoleCurrentModel';
import { circularAperturePattern } from '$lib/utils/antennaMath';

describe('shapes', () => {
  it('linePath verbindet Punkte und schließt auf Wunsch', () => {
    expect(linePath([])).toBe('');
    expect(
      linePath([
        [0, 0],
        [10, 5]
      ])
    ).toBe('M0.0 0.0L10.0 5.0');
    expect(linePath([[1, 2]], true)).toMatch(/Z$/);
  });

  it('arrowPath endet mit der Spitze im Ziel und bleibt ohne Länge leer', () => {
    expect(arrowPath([0, 0], [100, 0]).tip).toMatch(/^M100\.0 0\.0L/);
    expect(arrowPath([0, 0], [100, 0], 10).shaft).toBe('M0.0 0.0L90.0 0.0');
    expect(arrowPath([5, 5], [5, 5])).toEqual({ shaft: '', tip: '' });
  });

  it('arcPath zählt gegen den Uhrzeigersinn ab rechts', () => {
    // 90° liegt oben, in SVG also bei kleinerem y.
    expect(arcPath([0, 0], 10, 0, 90)).toBe('M10.0 0.0A10.0 10.0 0 0 0 0.0 -10.0');
    expect(arcPath([0, 0], 10, 0, 270)).toContain(' 0 1 0 ');
  });
});

describe('standingWaveVoltage', () => {
  it('hat Maximum 1 + Γ an der Antenne und Minimum 1 − Γ bei λ/4', () => {
    expect(standingWaveVoltage(0.5, 0)).toBeCloseTo(1.5, 12);
    expect(standingWaveVoltage(0.5, 0.25)).toBeCloseTo(0.5, 12);
    expect(standingWaveVoltage(0.5, 0.5)).toBeCloseTo(1.5, 12);
  });

  it('ist bei Anpassung überall 1; das Verhältnis der Extreme ist das SWR', () => {
    expect(standingWaveVoltage(0, 0.13)).toBeCloseTo(1, 12);
    const reflection = 1 / 3;
    expect(standingWaveVoltage(reflection, 0) / standingWaveVoltage(reflection, 0.25)).toBeCloseTo(
      2,
      9
    );
  });
});

describe('circularAperturePattern', () => {
  const beamwidthDeg = 3;

  it('fällt an der halben Halbwertsbreite auf 1/√2', () => {
    expect(circularAperturePattern(0, beamwidthDeg)).toBe(1);
    expect(circularAperturePattern(beamwidthDeg / 2, beamwidthDeg)).toBeCloseTo(Math.SQRT1_2, 3);
  });

  it('hat die erste Nebenkeule bei −17,6 dB', () => {
    let peak = 0;
    for (let deg = 4; deg < 6; deg += 0.01) {
      peak = Math.max(peak, circularAperturePattern(deg, beamwidthDeg));
    }
    expect(20 * Math.log10(peak)).toBeCloseTo(-17.57, 1);
  });
});

describe('feedShortLabel', () => {
  it('ordnet den Fußpunkt nach der Länge ein', () => {
    expect(feedShortLabel(0.05)).toContain('wenige Ω');
    expect(feedShortLabel(0.3)).toContain('unter 73 Ω');
    expect(feedShortLabel(0.5)).toContain('Strombauch');
    expect(feedShortLabel(1)).toContain('Stromknoten');
  });
});
