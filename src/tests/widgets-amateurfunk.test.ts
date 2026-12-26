/**
 * Rechenmodell des Amateurfunk-Widgets „Betriebsarten im Maßstab":
 * Bandbreiten, Rauschleistung k·T·B und der Gewinn gegenüber SSB.
 */
import { describe, it, expect } from 'vitest';
import {
  findMode,
  noiseAdvantageDb,
  noiseFloorDbm,
  referenceBandwidthHz,
  AMATEUR_MODES,
  MODE_AXIS_HZ,
  REFERENCE_MODE_ID
} from '$lib/components/widgets/ModeBandwidthModel';
import { calculateThermalNoiseDbm } from '$lib/utils/calculations';

describe('Betriebsarten-Katalog', () => {
  it('ist nach Bandbreite aufsteigend sortiert und eindeutig', () => {
    const ids = AMATEUR_MODES.map((mode) => mode.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (let i = 1; i < AMATEUR_MODES.length; i++) {
      expect(AMATEUR_MODES[i].bandwidthHz).toBeGreaterThan(AMATEUR_MODES[i - 1].bandwidthHz);
    }
  });

  it('nennt die Bezugswerte: FT8 50 Hz, SSB 2,7 kHz, FM 12,5 kHz', () => {
    expect(findMode('ft8')?.bandwidthHz).toBe(50);
    expect(findMode('ssb')?.bandwidthHz).toBe(2700);
    expect(findMode('fm')?.bandwidthHz).toBe(12_500);
    expect(referenceBandwidthHz()).toBe(2700);
    expect(REFERENCE_MODE_ID).toBe('ssb');
  });
});

describe('Rauschen und Gewinn', () => {
  it('FT8 nimmt gegenüber SSB 17,3 dB weniger Rauschen auf', () => {
    expect(noiseAdvantageDb(50, 2700)).toBeCloseTo(10 * Math.log10(54), 10);
    expect(noiseAdvantageDb(50, 2700)).toBeCloseTo(17.32, 2);
  });

  it('halbe Bandbreite sind genau 3 dB', () => {
    expect(noiseAdvantageDb(1350, 2700)).toBeCloseTo(10 * Math.log10(2), 10);
    expect(noiseAdvantageDb(2700, 2700)).toBeCloseTo(0, 10);
    expect(noiseAdvantageDb(0, 2700)).toBe(0);
  });

  it('Rauschleistung folgt N = k·T·B: 2,7 kHz ergeben −139,7 dBm bei 290 K', () => {
    expect(noiseFloorDbm(2700)).toBeCloseTo(calculateThermalNoiseDbm(2700), 12);
    expect(noiseFloorDbm(2700)).toBeCloseTo(-139.66, 2);
    expect(noiseFloorDbm(50)).toBeCloseTo(-157.0, 1);
    // Zehnfache Bandbreite sind 10 dB mehr Rauschen.
    expect(noiseFloorDbm(27_000) - noiseFloorDbm(2700)).toBeCloseTo(10, 6);
  });
});

describe('Gemeinsame Achse der Balken', () => {
  it('umfasst jede Betriebsart, keine wird abgeschnitten', () => {
    const [min, max] = MODE_AXIS_HZ;
    for (const mode of AMATEUR_MODES) {
      expect(mode.bandwidthHz, mode.id).toBeGreaterThan(min);
      expect(mode.bandwidthHz, mode.id).toBeLessThan(max);
    }
  });

  it('reicht über sechs volle Dekaden', () => {
    const [min, max] = MODE_AXIS_HZ;
    expect(Math.log10(max / min)).toBeCloseTo(6, 12);
  });
});
