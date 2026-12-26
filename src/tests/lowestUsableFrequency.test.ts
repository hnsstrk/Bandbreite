/**
 * LUF nach ITU-R P.533-14, 5.3.2, und Sonnenfleckenzahl nach ITU-R P.371-9.
 */
import { describe, it, expect } from 'vitest';
import {
  GYRO_FREQUENCY_MHZ,
  lowestUsableFrequencyMHz,
  NOON_COS_ZENITH,
  sunspotNumberFromFlux
} from '$lib/utils/lowestUsableFrequency';

describe('sunspotNumberFromFlux', () => {
  it('kehrt Gl. (4) aus P.371-9 um', () => {
    for (const r12 of [0, 50, 100, 150]) {
      const flux = 63.7 + 0.728 * r12 + 8.9e-4 * r12 * r12;
      expect(sunspotNumberFromFlux(flux)).toBeCloseTo(r12, 6);
    }
    expect(sunspotNumberFromFlux(50)).toBe(0);
  });
});

describe('lowestUsableFrequencyMHz', () => {
  const noon = (distanceKm: number, sunspotNumber: number) =>
    lowestUsableFrequencyMHz({ distanceKm, cosZenith: NOON_COS_ZENITH, sunspotNumber });

  it('ergibt nachts √(D/3000), Gl. (36)', () => {
    const night = (distanceKm: number) =>
      lowestUsableFrequencyMHz({ distanceKm, cosZenith: 0, sunspotNumber: 100 });
    expect(night(3000)).toBeCloseTo(1, 10);
    expect(night(12000)).toBeCloseTo(2, 10);
  });

  it('trifft die Handrechnung für 3000 km, R12 = 50', () => {
    // Unabhängig über den Erhebungswinkel gerechnet: Δ = 4,2615°,
    // cos i90 = 0,18175, Schrägweg 3121 km → ln(9,5·10⁶/3121) = 8,0209
    const absorption = 1.45 * 2 * Math.sqrt(Math.cos((50 * Math.PI) / 180));
    const expected = 5.3 * Math.sqrt(absorption / (0.18175 * 8.0209)) - GYRO_FREQUENCY_MHZ;
    expect(noon(3000, 50)).toBeCloseTo(expected, 3);
  });

  it('steigt mit der Sonnenaktivität, bleibt aber weit unter der halben MUF im Maximum', () => {
    expect(noon(3000, 200)).toBeGreaterThan(noon(3000, 50));
    // Früher galt LUF = 0,5·MUF, bei F10,7 = 300 also 23 MHz
    expect(noon(3000, sunspotNumberFromFlux(300))).toBeLessThan(10);
  });

  it('gibt ohne Strecke 0 zurück', () => {
    expect(noon(0, 50)).toBe(0);
  });
});
