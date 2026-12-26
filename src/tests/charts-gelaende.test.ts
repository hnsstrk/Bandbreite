/**
 * Geländeschnitt: Erdparabel und engste Stelle einer Funkstrecke.
 *
 * Referenz: Erdbuckel h = d₁·d₂ / (2·k·R) mit R = 6371 km; in der Mitte einer
 * 50-km-Strecke sind das bei k = 4/3 rund 36,8 m. Quelle: ITU-R P.834-9, P.530-18.
 */
import { describe, expect, it } from 'vitest';
import {
  earthBulgeM,
  earthDropM,
  exaggeration,
  placeGroundNames
} from '$lib/components/charts/terrain';
import {
  FRESNEL_LIMITS,
  computeFresnelPath,
  computeFresnelScene,
  describeClearance
} from '$lib/components/widgets/FresnelModel';
import { horizonDistanceKm } from '$lib/data/propagation';

describe('Erdparabel', () => {
  it('wölbt sich in der Mitte von 50 km um 36,8 m', () => {
    expect(earthBulgeM(25_000, 25_000)).toBeCloseTo(36.79, 1);
    expect(earthBulgeM(0, 50_000)).toBe(0);
  });

  it('fällt bis zum Fuß einer Antenne genau um deren Höhe', () => {
    for (const [h, k] of [
      [10, 4 / 3],
      [1.5, 1],
      [12_000, 1.5]
    ]) {
      expect(earthDropM(horizonDistanceKm(h, k) * 1000, k)).toBeCloseTo(h, 6);
    }
  });

  it('nennt die Überhöhung', () => {
    expect(
      exaggeration(
        (x) => x * 0.1,
        (y) => 100 - y * 20
      )
    ).toBeCloseTo(200, 9);
  });
});

describe('engste Stelle', () => {
  it('stellt das Hindernis auf den Erdbuckel', () => {
    const path = computeFresnelPath(10_000, 5.8e9, 0.5, 10, 20);
    expect(path.bulgeM).toBeCloseTo(1.47, 2);
    expect(path.tightest.cause).toBe('hindernis');
    expect(path.tightest.clearance.clearanceM).toBeCloseTo(10 - path.bulgeM, 9);
  });

  it('meldet bei 50 km zwischen 20-m-Masten den Boden, nicht „frei"', () => {
    // Ohne Erdkrümmung wäre die Strecke frei.
    expect(computeFresnelScene(50_000, 80e9, 0.05, 0, 20).clearance.status).toBe('frei');
    const { tightest } = computeFresnelPath(50_000, 80e9, 0.05, 0, 20);
    expect(tightest.cause).toBe('boden');
    expect(tightest.clearance.status).toBe('blockiert');
    expect(describeClearance(tightest).title).toBe('Sichtlinie blockiert');
  });

  it('lässt kurze Strecken praktisch unverändert', () => {
    const flat = computeFresnelScene(1000, 5.8e9, 0.5, 10, 20);
    const curved = computeFresnelPath(1000, 5.8e9, 0.5, 10, 20);
    expect(curved.clearance.clearanceM).toBeCloseTo(flat.clearance.clearanceM, 1);
    expect(FRESNEL_LIMITS.obstaclePosition.default).toBe(0.5);
  });

  it('nennt freien und nötigen Abstand', () => {
    const { tightest } = computeFresnelPath(10_000, 5.8e9, 0.5, 10, 20);
    expect(describeClearance(tightest).text).toBe(
      'Am Hindernis sind 8,5 m frei, nötig sind 6,8 m.'
    );
  });
});

describe('Namen im Boden', () => {
  /** Kuppe bei x = 200, Oberfläche fällt zu beiden Seiten ab */
  const surfaceY = (px: number) => 100 + (px - 200) ** 2 / 500;
  const scene = { surfaceY, left: 40, right: 380, bottom: 260, obstacles: [] };
  const top = { x: 200, y: 100, width: 80 };
  const beside = { x: 230, y: surfaceY(230), width: 130 };

  it('setzt beide Namen ganz unter die Oberfläche und getrennt voneinander', () => {
    const [a, b] = placeGroundNames([top, beside], scene);
    if (!a || !b) throw new Error('beide Namen müssen Platz finden');
    for (const box of [a, b]) {
      for (let px = box.x0; px <= box.x1; px += 5) expect(box.y0).toBeGreaterThan(surfaceY(px));
      expect(box.x0).toBeGreaterThanOrEqual(scene.left);
      expect(box.x1).toBeLessThanOrEqual(scene.right);
      expect(box.y1).toBeLessThanOrEqual(scene.bottom);
    }
    expect(a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0).toBe(true);
  });

  it('weicht einem Hindernis aus', () => {
    const mast = { x0: 210, x1: 212, y0: 0, y1: 300 };
    const [box] = placeGroundNames([top], { ...scene, obstacles: [mast] });
    expect(box && (box.x1 < mast.x0 || box.x0 > mast.x1)).toBe(true);
  });

  it('stellt den Namen neben die Führungslinie, wenn der Mast dicht am Punkt steht', () => {
    const mast = { x0: 202, x1: 204, y0: 0, y1: 300 };
    const [box] = placeGroundNames([top], { ...scene, obstacles: [mast] });
    expect(box && box.x1 < top.x).toBe(true);
  });

  it('lässt weg, was nicht passt, den ersten Namen zuletzt', () => {
    const flat = { ...scene, bottom: 130 };
    const [a, b] = placeGroundNames([top, { ...beside, width: 400 }], flat);
    expect(a).not.toBeNull();
    expect(b).toBeNull();
    expect(placeGroundNames([], scene)).toEqual([]);
  });
});
