/**
 * Tests für die Widget-Logik Fresnel (W5), dB-Spielplatz (W10),
 * Dämpfungsfenster (W8) und Ausbreitungs-Sandkasten (W9)
 */
import { describe, it, expect } from 'vitest';
import { computeFresnelScene, FRESNEL_ELLIPSE_SAMPLES } from '$lib/components/widgets/FresnelModel';
import {
  dbToPowerRatio,
  dbToVoltageRatio,
  powerRatioToDb,
  voltageRatioToDb,
  buildDecibelTable,
  accumulateChain,
  chainTotalDbm,
  DEFAULT_CHAIN
} from '$lib/components/widgets/DecibelModel';
import {
  WINDOW_MARKERS,
  WINDOW_CURVE_MAX_GHZ
} from '$lib/components/widgets/AttenuationWindowsModel';
import { calculateAtmosphericAttenuation } from '$lib/utils/atmosphericAttenuation';
import {
  classifyMode,
  estimateGroundWaveRangeKm,
  computePropagationScene
} from '$lib/components/widgets/PropagationModel';
import { calculateRadioHorizon } from '$lib/data/propagation';

const C = 299792458;

describe('computeFresnelScene (W5)', () => {
  it('5,8 GHz, 10 km → r₁ in Streckenmitte ≈ 11,37 m', () => {
    const scene = computeFresnelScene(10_000, 5.8e9, 0.5, 0, 20, C);
    expect(scene.midRadiusM).toBeCloseTo(11.37, 2);
    expect(scene.clearance.radiusM).toBeCloseTo(11.37, 2);
  });

  it('Ellipse hat Stützstellen mit Radius 0 an beiden Antennen', () => {
    const scene = computeFresnelScene(10_000, 5.8e9, 0.5, 0, 20, C);
    expect(scene.ellipse).toHaveLength(FRESNEL_ELLIPSE_SAMPLES + 1);
    expect(scene.ellipse[0].rM).toBe(0);
    expect(scene.ellipse[FRESNEL_ELLIPSE_SAMPLES].rM).toBe(0);
  });

  it('Hindernis 10 m hoch bei 20 m Antennen → 10 m unter Sichtlinie, frei', () => {
    const scene = computeFresnelScene(10_000, 5.8e9, 0.5, 10, 20, C);
    expect(scene.obstacleAboveLosM).toBe(-10);
    expect(scene.clearance.status).toBe('frei');
  });

  it('Hindernis 25 m hoch bei 20 m Antennen → blockiert mit Dämpfung', () => {
    const scene = computeFresnelScene(10_000, 5.8e9, 0.5, 25, 20, C);
    expect(scene.clearance.status).toBe('blockiert');
    expect(scene.clearance.lossDb).toBeGreaterThan(6);
  });

  it('Hindernisposition teilt die Strecke in d₁ und d₂', () => {
    const scene = computeFresnelScene(10_000, 5.8e9, 0.25, 0, 20, C);
    expect(scene.d1M).toBe(2500);
    expect(scene.d2M).toBe(7500);
  });
});

describe('Dezibel (W10)', () => {
  it('3 dB → Leistungsfaktor 1,995', () => {
    expect(dbToPowerRatio(3)).toBeCloseTo(1.995, 3);
  });

  it('6 dB → Spannungsfaktor 1,995, 20 dB → Spannungsfaktor 10', () => {
    expect(dbToVoltageRatio(6)).toBeCloseTo(1.995, 3);
    expect(dbToVoltageRatio(20)).toBeCloseTo(10, 6);
  });

  it('Umkehrung: Faktor 2 → 3,01 dB Leistung / 6,02 dB Spannung', () => {
    expect(powerRatioToDb(2)).toBeCloseTo(3.0103, 3);
    expect(voltageRatioToDb(2)).toBeCloseTo(6.0206, 3);
    expect(powerRatioToDb(0)).toBe(-Infinity);
  });

  it('Tabelle enthält ±-Werte mit korrekten Faktoren', () => {
    const table = buildDecibelTable([10, -3]);
    expect(table[0].powerRatio).toBeCloseTo(10, 6);
    expect(table[1].powerRatio).toBeCloseTo(0.5012, 3);
    expect(table[1].voltageRatio).toBeCloseTo(0.7079, 3);
  });

  it('Kettenrechnung summiert laufend', () => {
    const points = accumulateChain(DEFAULT_CHAIN);
    expect(points[0].levelDbm).toBe(DEFAULT_CHAIN[0].db);
    expect(points[points.length - 1].levelDbm).toBeCloseTo(chainTotalDbm(DEFAULT_CHAIN), 9);
    expect(chainTotalDbm(DEFAULT_CHAIN)).toBe(20 - 3 + 12 - 100 + 12);
  });
});

describe('Dämpfungsfenster (W8)', () => {
  const air = (ghz: number, waterVaporDensity = 7.5) =>
    calculateAtmosphericAttenuation(ghz, {
      temperatureK: 288.15,
      pressureHpa: 1013.25,
      waterVaporDensity
    });

  it('60-GHz-Sauerstoffpeak liegt über dem Ka-Fenster (35 GHz)', () => {
    expect(air(60).total).toBeGreaterThan(5);
    expect(air(35).total).toBeLessThan(0.3);
    expect(air(60).total).toBeGreaterThan(air(35).total * 20);
  });

  it('mehr Wasserdampf erhöht die Dämpfung bei 22 GHz, nicht bei 60 GHz (Sauerstoff)', () => {
    expect(air(22.235, 20).waterVapor).toBeGreaterThan(air(22.235, 0).waterVapor * 5);
    expect(air(22.235, 20).oxygen).toBeCloseTo(air(22.235, 0).oxygen, 1);
  });

  it('Marker enthalten die Peaks 22, 60, 118, 183 GHz und die Fenster 35/94 GHz', () => {
    const peakFrequencies = WINDOW_MARKERS.filter((m) => m.kind === 'peak').map((m) =>
      Math.round(m.frequencyGHz)
    );
    expect(peakFrequencies).toEqual(expect.arrayContaining([22, 60, 119, 183]));
    const windowFrequencies = WINDOW_MARKERS.filter((m) => m.kind === 'window').map(
      (m) => m.frequencyGHz
    );
    expect(windowFrequencies).toEqual(expect.arrayContaining([35, 94]));
    expect(WINDOW_MARKERS.every((m) => m.frequencyGHz <= WINDOW_CURVE_MAX_GHZ)).toBe(true);
  });
});

describe('Ausbreitungs-Sandkasten (W9)', () => {
  it('klassifiziert den Modus nach Frequenz', () => {
    expect(classifyMode(200e3)).toBe('bodenwelle');
    expect(classifyMode(7e6)).toBe('raumwelle');
    expect(classifyMode(145e6)).toBe('sichtlinie');
  });

  it('Bodenwellenreichweite fällt mit der Frequenz (300 km → 30 km)', () => {
    expect(estimateGroundWaveRangeKm(30e3)).toBeCloseTo(300, 6);
    expect(estimateGroundWaveRangeKm(3e6)).toBeCloseTo(30, 6);
    expect(estimateGroundWaveRangeKm(300e3)).toBeGreaterThan(30);
    expect(estimateGroundWaveRangeKm(300e3)).toBeLessThan(300);
  });

  it('Horizont: 30 m + 10 m → ≈ 22,6 km + 13,1 km', () => {
    const scene = computePropagationScene(30, 10, 145e6, true);
    expect(scene.horizonTxKm).toBeCloseTo(calculateRadioHorizon(30), 6);
    expect(scene.horizonTxKm).toBeCloseTo(22.6, 1);
    expect(scene.horizonRxKm).toBeCloseTo(13.0, 1);
    expect(scene.losMaxKm).toBeCloseTo(scene.horizonTxKm + scene.horizonRxKm, 6);
    expect(scene.mode).toBe('sichtlinie');
    expect(scene.skipDistanceKm).toBeNull();
  });

  it('Raumwelle bei 14 MHz tagsüber: Sprungdistanz > Bodenwelle → tote Zone', () => {
    const scene = computePropagationScene(30, 10, 14e6, true);
    expect(scene.mode).toBe('raumwelle');
    expect(scene.skipDistanceKm).not.toBeNull();
    expect(scene.skipZone).not.toBeNull();
    expect(scene.skipZone!.toKm).toBeGreaterThan(scene.skipZone!.fromKm);
  });

  it('nachts ist die MUF niedriger als tagsüber', () => {
    const day = computePropagationScene(30, 10, 7e6, true);
    const night = computePropagationScene(30, 10, 7e6, false);
    expect(night.mufKm3000MHz).toBeLessThan(day.mufKm3000MHz);
    expect(night.reflectionHeightKm).toBeGreaterThan(day.reflectionHeightKm);
  });

  it('Frequenz über der MUF → keine Reflexion', () => {
    const scene = computePropagationScene(30, 10, 29e6, false);
    expect(scene.skipDistanceKm).toBeNull();
  });
});
