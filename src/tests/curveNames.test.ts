import { describe, expect, it } from 'vitest';
import { boxesAlong } from '$lib/components/plot/labels';
import { placeCurveNames, type CurveName } from '$lib/components/charts/curveNames';

const bounds = { x0: 0, y0: 0, x1: 300, y1: 200 };
const flat = (y: number) => [
  { x: 0, y },
  { x: 300, y }
];
const name = (id: string, points: CurveName['points'], x = 100): CurveName => ({
  id,
  text: id,
  width: 60,
  points,
  x
});

describe('placeCurveNames', () => {
  it('setzt den Namen an die gewünschte Stelle über die Kurve', () => {
    const [placed] = placeCurveNames([name('a', flat(100))], bounds, boxesAlong(flat(100)));
    expect(Math.abs(placed.x - 100)).toBeLessThanOrEqual(8);
    expect(placed.box.y1).toBeLessThan(100);
  });

  it('hält zwei Namen und beide Kurven auseinander', () => {
    const curves = [flat(100), flat(110)];
    const obstacles = curves.flatMap(boxesAlong);
    const [a, b] = placeCurveNames([name('a', curves[0]), name('b', curves[1])], bounds, obstacles);
    expect(a.box.y1).toBeLessThan(100);
    expect(b.box.y0).toBeGreaterThan(110);
  });

  it('meidet Stellen, an denen eine zweite Kurve dicht daneben läuft', () => {
    const own = flat(100);
    const other = [
      { x: 0, y: 104 },
      { x: 180, y: 104 },
      { x: 200, y: 20 },
      { x: 300, y: 20 }
    ];
    const [placed] = placeCurveNames(
      [name('a', own), name('b', other)],
      bounds,
      [own, other].flatMap(boxesAlong)
    );
    expect(placed.x).toBeGreaterThanOrEqual(180);
  });

  it('lässt einen Namen weg, wenn die Kurve dafür zu kurz ist oder fehlt', () => {
    const short = [
      { x: 10, y: 100 },
      { x: 40, y: 100 }
    ];
    const gap = flat(NaN);
    expect(placeCurveNames([name('a', short), name('b', gap)], bounds, [])).toEqual([]);
  });
});
