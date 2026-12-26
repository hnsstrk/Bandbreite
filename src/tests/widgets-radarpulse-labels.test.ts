import { describe, expect, it } from 'vitest';
import {
  LABEL_ASCENT,
  LABEL_DESCENT,
  placePulseLabels,
  type PulseLabel
} from '$lib/components/widgets/RadarPulseLabels';

/** Maße der Bühne bei 390 px Fensterbreite */
const BASE = { left: 48, right: 320, bottom: 348, limitBelow: false, limitWidth: 118 };
const APEX = { from: 270, to: 271, x: 270.5, y: 347.8, width: 116 };

const hitsCursor = (label: PulseLabel, x: number) =>
  label.x < x + 5 && label.x + label.width > x - 5;
const meet = (a: PulseLabel, b: PulseLabel) =>
  a.x < b.x + b.width &&
  a.x + a.width > b.x &&
  a.y - LABEL_ASCENT < b.y + LABEL_DESCENT &&
  a.y + LABEL_DESCENT > b.y - LABEL_ASCENT;

describe('placePulseLabels', () => {
  it('hält beide Texte bei größter Entfernung und PRF frei, wo immer die Zeitmarke steht', () => {
    for (let cursorX = 48; cursorX <= 320; cursorX += 4) {
      const { limit, apparent } = placePulseLabels({ ...BASE, cursorX, limitY: 324, apex: APEX });
      expect(apparent).toBeDefined();
      for (const label of [limit, apparent!]) {
        expect(hitsCursor(label, cursorX), `Zeitmarke ${cursorX}`).toBe(false);
        expect(label.x).toBeGreaterThanOrEqual(BASE.left);
        expect(label.x + label.width).toBeLessThanOrEqual(BASE.right);
        expect(label.y + LABEL_DESCENT).toBeLessThanOrEqual(BASE.bottom);
      }
      expect(meet(limit, apparent!), `Zeitmarke ${cursorX}`).toBe(false);
    }
  });

  it('setzt „scheinbar“ über die Spitze, wenn dort Platz ist', () => {
    const { apparent } = placePulseLabels({
      ...BASE,
      cursorX: 60,
      limitY: 150,
      apex: { from: 150, to: 210, x: 180, y: 280, width: 100 }
    });
    expect(apparent).toEqual({ x: 130, y: 272, width: 100 });
  });

  it('liefert ohne Mehrdeutigkeit nur die Grenze, rechts am Rand', () => {
    const { limit, apparent } = placePulseLabels({ ...BASE, cursorX: 100, limitY: 200 });
    expect(apparent).toBeUndefined();
    expect(limit).toEqual({ x: 198, y: 194, width: 118 });
  });
});
