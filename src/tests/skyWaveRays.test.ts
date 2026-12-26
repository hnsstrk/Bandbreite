/** Tests für das Strahlenmodell der Raumwelle und die Zeichengeometrie. */
import { describe, expect, it } from 'vitest';
import {
  arcPath,
  earthView,
  groundDistanceAtHeightKm,
  landingRangeKm,
  reflectingLayers,
  traceRay
} from '$lib/components/charts/skyWaveRays';
import {
  calculateSkipDistance,
  calculateSkipDistanceForFrequency,
  EARTH_RADIUS_KM
} from '$lib/data/propagation';

const day = { solarFlux: 100, isNight: false, sporadicE: false };
const night = { ...day, isNight: true };

describe('Strahlen der Raumwelle', () => {
  it('halbe Sprungweite entspricht calculateSkipDistance', () => {
    for (const elevation of [5, 20, 60]) {
      expect(2 * groundDistanceAtHeightKm(elevation, 300)).toBeCloseTo(
        calculateSkipDistance(300, elevation),
        6
      );
    }
    expect(groundDistanceAtHeightKm(90, 300)).toBeCloseTo(0, 9);
  });

  it('nachts beginnt der Empfang dort, wo die F2-Schicht gerade noch reflektiert', () => {
    const { criticalMHz, heightKm } = reflectingLayers(night)[0];
    const skip = calculateSkipDistanceForFrequency(7, criticalMHz, heightKm)!;
    const { minKm } = landingRangeKm(7, night)!;
    expect(minKm).toBeGreaterThanOrEqual(skip);
    expect(minKm).toBeLessThan(skip * 1.05);
  });

  it('steile Strahlen laufen ins All, flache kehren um', () => {
    expect(traceRay(80, 14, day)).toMatchObject({ outcome: 'durchgehend', landingKm: null });
    expect(traceRay(10, 14, day).outcome).toBe('reflektiert');
  });

  it('unter der LUF endet der Strahl am Tag in der D-Schicht, nachts nicht', () => {
    expect(traceRay(5, 1.8, day).outcome).toBe('absorbiert');
    expect(traceRay(5, 1.8, night).outcome).toBe('reflektiert');
  });

  it('eine sporadische E-Schicht wirft zurück, was sonst durchginge', () => {
    expect(traceRay(10, 28, day).outcome).toBe('durchgehend');
    expect(traceRay(10, 28, { ...day, sporadicE: true }).layer?.id).toBe('es');
  });

  it('weit über der MUF kehrt kein Strahl zurück', () => {
    expect(landingRangeKm(30, night)).toBeNull();
  });
});

describe('Zeichengeometrie der Raumwelle', () => {
  const box = { left: 10, right: 810, top: 20, bottom: 420 };

  it('Enden der Strecke liegen am unteren Rand, die höchste Höhe in der Mitte oben', () => {
    const view = earthView(box, 4000, 400);
    expect(view.point(0, 0).x).toBeCloseTo(box.left, 6);
    expect(view.point(4000, 0).x).toBeCloseTo(box.right, 6);
    expect(view.point(0, 0).y).toBeCloseTo(box.bottom, 6);
    expect(view.point(2000, 400).y).toBeCloseTo(box.top, 6);
  });

  it('ein waagerechter Strahl bleibt über dem Boden', () => {
    const view = earthView(box, 4000, 400);
    const start = view.point(0, 0);
    // Tangente am Sender: in der Entfernung d liegt sie d²/(2R) über dem Boden
    const end = view.point(1000, EARTH_RADIUS_KM * (1 / Math.cos(1000 / EARTH_RADIUS_KM) - 1));
    const ground = view.point(500, 0);
    const lineY = start.y + ((end.y - start.y) * (ground.x - start.x)) / (end.x - start.x);
    expect(lineY).toBeLessThan(ground.y);
  });

  it('Bogenpfad enthält alle Stützstellen', () => {
    expect(arcPath(earthView(box, 100, 1), 0, 100, 0, 4).match(/[ML]/g)).toHaveLength(5);
  });
});
