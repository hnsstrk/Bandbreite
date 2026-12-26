/** Rechenteile der Diagrammbausteine (`src/lib/components/plot`). */
import { describe, expect, it } from 'vitest';
import { scaleLinear, scaleLog } from 'd3-scale';
import { orderedColors } from '$lib/components/plot/colors';
import { centerWindow, fitWindow, zoomWindow } from '$lib/components/plot/domainWindow';
import {
  shortFrequency,
  shortFrequencyRange,
  shortLength,
  shortNumber,
  shortPower
} from '$lib/components/plot/format';
import { plotFrame, plotHeight } from '$lib/components/plot/frame.svelte';
import {
  boxesAlong,
  freeSpans,
  lineAround,
  MAX_LEADER,
  nameSide,
  placeLabels,
  spreadPositions
} from '$lib/components/plot/labels';
import { laneLayout } from '$lib/components/plot/lanes';
import { measureText } from '$lib/components/plot/measureText.svelte';
import { valueAfterKey, valueAt } from '$lib/components/plot/pointerValue';
import { axisTicks } from '$lib/components/plot/ticks';

describe('Rahmen', () => {
  it('hält je Diagrammart Mindest- und Höchsthöhe ein', () => {
    expect(plotHeight('curve', 1000)).toBe(420);
    expect(plotHeight('curve', 366)).toBe(280);
    expect(plotHeight('curve', 2200)).toBe(560);
    expect(plotHeight('square', 366)).toBe(366);
  });

  it('nimmt höchstens 70 % der Fensterhöhe, nie weniger als die Mindesthöhe', () => {
    expect(plotHeight('curve', 2200, 600)).toBe(420);
    expect(plotHeight('curve', 2200, 300)).toBe(280);
  });

  it('rechnet die Kanten aus Breite und Rand', () => {
    const frame = plotFrame(1000, { left: 60, right: 100, top: 10, bottom: 30, height: 200 });
    expect(frame).toMatchObject({ left: 60, right: 900, top: 10, bottom: 170, compact: false });
    expect(plotFrame(400).compact).toBe(true);
  });
});

describe('Kurze Werte', () => {
  it('lässt angehängte Nullen weg und wählt die Einheit', () => {
    expect(shortFrequency(100e6)).toBe('100 MHz');
    expect(shortFrequency(2.4e9)).toBe('2,4 GHz');
    expect(shortFrequency(3)).toBe('3 Hz');
    expect(shortFrequency(30e21)).toBe('30 ZHz');
    expect(shortLength(10e-15)).toBe('10 fm');
    expect(shortLength(0.3)).toBe('30 cm');
    expect(shortPower(500e3)).toBe('500 kW');
    expect(shortNumber(0.0025)).toBe('0,0025');
    expect(shortNumber(0)).toBe('0');
  });

  it('springt beim Aufrunden in die nächste Einheit', () => {
    expect(shortFrequency(999_960)).toBe('1 MHz');
  });

  it('nennt eine gemeinsame Einheit im Bereich nur einmal', () => {
    expect(shortFrequencyRange(88e6, 108e6)).toBe('88–108 MHz');
    expect(shortFrequencyRange(300e6, 3e9)).toBe('300 MHz – 3 GHz');
  });
});

describe('Achsenmarken', () => {
  const labels = (ticks: { label?: string }[]) => ticks.flatMap((t) => t.label ?? []);

  it('beschriftet jede Dekade und bei Platz auch 2 und 5', () => {
    const wide = axisTicks(scaleLog([1e6, 1e9], [0, 900]), shortFrequency);
    expect(labels(wide)).toEqual([
      '1 MHz',
      '2 MHz',
      '5 MHz',
      '10 MHz',
      '20 MHz',
      '50 MHz',
      '100 MHz',
      '200 MHz',
      '500 MHz',
      '1 GHz'
    ]);
    const narrow = axisTicks(scaleLog([1e6, 1e9], [0, 260]), shortFrequency);
    expect(labels(narrow)).toEqual(['1 MHz', '10 MHz', '100 MHz', '1 GHz']);
  });

  it('lässt bei wenig Platz je Dekade die kleinen Marken weg', () => {
    const steps = axisTicks(scaleLog([1e6, 1e9], [0, 150]), shortFrequency);
    expect(steps.map((t) => t.value)).toEqual([1e6, 1e7, 1e8, 1e9]);
  });

  it('beschriftet bei sehr wenig Platz jede dritte Dekade, behält aber alle Marken', () => {
    const ticks = axisTicks(scaleLog([3, 30e21], [0, 1300]), shortFrequency);
    expect(ticks).toHaveLength(22);
    expect(labels(ticks)).toEqual(['1 kHz', '1 MHz', '1 GHz', '1 THz', '1 PHz', '1 EHz', '1 ZHz']);
  });

  it('nimmt unter einer Dekade runde Werte in gleichen Schritten', () => {
    const ticks = axisTicks(scaleLog([70e6, 223e6], [0, 1300]), shortFrequency);
    expect(labels(ticks)).toContain('150 MHz');
    expect(ticks.filter((tick) => tick.major).map((tick) => tick.value)).toEqual([1e8]);
  });

  it('hält den Mindestabstand zwischen allen Texten ein', () => {
    for (const width of [180, 366, 700, 1400]) {
      const ticks = axisTicks(scaleLog([3, 3e22], [0, width]), shortFrequency);
      const boxes = ticks
        .filter((t) => t.label)
        .map((t) => {
          const w = measureText(t.label as string, 12, 600);
          const start = t.anchor === 'start' ? t.at : t.anchor === 'end' ? t.at - w : t.at - w / 2;
          return [start, start + w];
        })
        .sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < boxes.length; i++) {
        expect(boxes[i][0] - boxes[i - 1][1]).toBeGreaterThanOrEqual(14 - 1e-6);
      }
    }
  });

  it('rückt Texte am Rand nach innen', () => {
    const ticks = axisTicks(scaleLog([1e6, 1e9], [50, 500]), shortFrequency, { bounds: [44, 502] });
    expect(ticks[0].anchor).toBe('start');
    expect(ticks[ticks.length - 1].anchor).toBe('end');
  });

  it('nimmt auf linearen Achsen runde Werte und kommt mit umgekehrter Richtung zurecht', () => {
    const ticks = axisTicks(scaleLinear([40, 160], [300, 20]), String, { vertical: true });
    expect(labels(ticks)).toEqual(['40', '60', '80', '100', '120', '140', '160']);
    expect(ticks.every((t) => t.major)).toBe(true);
  });

  it('übernimmt eigene Werte innerhalb der Skala', () => {
    const ticks = axisTicks(scaleLinear([0, 24], [0, 600]), String, {
      values: [0, 6, 12, 18, 24, 30]
    });
    expect(ticks.map((t) => t.value)).toEqual([0, 6, 12, 18, 24]);
  });
});

describe('Freie Stücke', () => {
  it('teilt an Linien und hält Abstand', () => {
    expect(freeSpans(0, 100, [], 4)).toEqual([[0, 100]]);
    expect(freeSpans(0, 100, [60, 20, 200], 4)).toEqual([
      [0, 16],
      [24, 56],
      [64, 100]
    ]);
  });

  it('misst Formelzeichen ohne den Unterstrich', () => {
    expect(measureText('P_r')).toBe(measureText('Pr'));
  });
});

describe('Namen an Punkten', () => {
  const bounds = { x0: 0, y0: 0, x1: 600, y1: 300 };

  it('setzt einen freien Punkt rechts daneben', () => {
    const { placed, hidden } = placeLabels([{ id: 'a', x: 100, y: 100, text: 'UKW' }], { bounds });
    expect(hidden).toEqual([]);
    expect(placed[0].x).toBeGreaterThan(100);
    expect(placed[0].leader).toBeUndefined();
  });

  it('weicht am rechten Rand nach links aus', () => {
    const { placed } = placeLabels([{ id: 'a', x: 590, y: 100, text: 'UKW' }], { bounds });
    expect(placed[0].x).toBeLessThan(590);
  });

  it('überdeckt weder Texte noch Punkte und hält die Führungslinie kurz', () => {
    const items = Array.from({ length: 24 }, (_, i) => ({
      id: `p${i}`,
      x: 250 + (i % 6) * 14,
      y: 120 + Math.floor(i / 6) * 14,
      text: `Dienst ${i}`,
      priority: i
    }));
    const { placed, hidden } = placeLabels(items, { bounds });
    expect(placed.length + hidden.length).toBe(items.length);
    expect(placed.length).toBeGreaterThan(8);
    const boxes = placed.map((l) => {
      const w = measureText(l.text, 12, 500);
      return { x0: l.x, x1: l.x + w, y0: l.y - 12, y1: l.y + 4 };
    });
    boxes.forEach((a, i) => {
      for (const b of boxes.slice(i + 1)) {
        expect(a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0).toBe(false);
      }
      for (const p of items) {
        expect(p.x > a.x0 && p.x < a.x1 && p.y > a.y0 && p.y < a.y1).toBe(false);
      }
    });
    for (const { leader } of placed) {
      if (!leader) continue;
      expect(Math.hypot(leader.x2 - leader.x1, leader.y2 - leader.y1)).toBeLessThanOrEqual(
        MAX_LEADER
      );
    }
  });

  it('hält Namen von einer Kurve fern, die Führungslinie darf sie kreuzen', () => {
    const curves = boxesAlong([
      { x: 0, y: 50 },
      { x: 600, y: 250 }
    ]);
    const { placed } = placeLabels([{ id: 'a', x: 300, y: 150, text: 'Arbeitspunkt' }], {
      bounds,
      curves
    });
    const box = { x0: placed[0].x, x1: placed[0].x + measureText('Arbeitspunkt', 12, 500) };
    const y0 = placed[0].y - 12;
    const hit = curves.some(
      (c) => c.x1 > box.x0 && c.x0 < box.x1 && c.y1 > y0 && c.y0 < placed[0].y + 4
    );
    expect(hit).toBe(false);
  });

  it('lässt bei Enge zuerst die Zweitangabe weg', () => {
    const { placed } = placeLabels(
      [{ id: 'a', x: 20, y: 20, text: 'UKW', detail: '100 kW EIRP' }],
      {
        bounds: { x0: 0, y0: 0, x1: 70, y1: 40 },
        leader: 0
      }
    );
    expect(placed[0].detail).toBeUndefined();
  });
});

describe('Namen an Kurvenenden', () => {
  it('lässt weit entfernte Werte stehen', () => {
    expect(spreadPositions([10, 100, 200], 15, 0, 300)).toEqual([10, 100, 200]);
  });

  it('rückt enge Werte symmetrisch auseinander und behält die Reihenfolge der Eingabe', () => {
    expect(spreadPositions([102, 98], 15, 0, 300)).toEqual([107.5, 92.5]);
  });

  it('bleibt am Rand in der Fläche', () => {
    const rows = spreadPositions([1, 2, 3], 15, 0, 300);
    expect(rows).toEqual([0, 15, 30]);
    expect(Math.max(...spreadPositions([299, 300, 300], 15, 0, 300))).toBeLessThanOrEqual(300);
  });

  it('verkleinert den Abstand, wenn die Höhe nicht reicht', () => {
    expect(spreadPositions([5, 5, 5], 15, 0, 20)).toEqual([0, 10, 20]);
  });
});

describe('Name einer senkrechten Schwelle', () => {
  const bounds = [50, 400] as const;

  it('steht auf der gewünschten Seite, solange keine Ableselinie ihn trifft', () => {
    expect(nameSide(200, 80, bounds, [])).toEqual({ x0: 206, toLeft: false });
    expect(nameSide(200, 80, bounds, [], true)).toEqual({ x0: 114, toLeft: true });
    expect(nameSide(200, 80, bounds, [300]).toLeft).toBe(false);
  });

  it('weicht der Ableselinie auf die andere Seite aus', () => {
    expect(nameSide(200, 80, bounds, [240]).toLeft).toBe(true);
    expect(nameSide(200, 80, bounds, [150], true).toLeft).toBe(false);
  });

  it('bleibt in der Fläche, auch wenn die Ableselinie ihn dort trifft', () => {
    expect(nameSide(100, 80, bounds, [140]).toLeft).toBe(false);
    expect(nameSide(380, 80, bounds, [340]).toLeft).toBe(true);
  });
});

describe('Ableselinie', () => {
  const box = (y0: number, y1: number, x0 = 0) => ({ x0, x1: x0 + 50, y0, y1 });

  it('setzt an Namen aus, auch am oberen Ende', () => {
    expect(lineAround(20, 10, 100, [])).toBe('M20 10V100');
    expect(lineAround(20, 10, 100, [box(40, 56)])).toBe('M20 10V40M20 56V100');
    expect(lineAround(20, 10, 100, [box(10, 26)])).toBe('M20 26V100');
    expect(lineAround(20, 10, 100, [box(40, 56, 200)])).toBe('M20 10V100');
  });

  it('läuft bei überlappenden Namen nicht zurück', () => {
    expect(lineAround(20, 10, 100, [box(40, 60), box(45, 50)])).toBe('M20 10V40M20 60V100');
  });
});

describe('Spuren', () => {
  const scale = scaleLog([1e6, 1e9], [100, 900]);

  it('trennt überlappende Dienste und zählt die Höhe', () => {
    const layout = laneLayout(
      [
        { id: 'a', name: 'Rundfunk', from: 10e6, to: 100e6 },
        { id: 'b', name: 'Amateurfunk', from: 20e6, to: 60e6 },
        { id: 'c', name: 'Außerhalb', from: 2e9, to: 3e9 }
      ],
      scale
    );
    expect(layout.bars).toHaveLength(2);
    expect(new Set(layout.bars.map((b) => b.lane)).size).toBe(2);
    expect(layout.height).toBe(40);
  });

  it('behält einen Balken ohne Namen, wenn nur der Name nicht passt', () => {
    const items = ['a', 'b'].map((id) => ({
      id,
      name: 'Sehr langer Name eines Dienstes',
      from: 100e6,
      to: 110e6
    }));
    const tight = laneLayout(items, scaleLog([90e6, 120e6], [0, 120]), 2);
    expect(tight.bars).toHaveLength(2);
    expect(tight.unlabelled).toHaveLength(2);
    expect(laneLayout(items, scale, 1).dropped).toHaveLength(1);
  });
});

describe('Ausschnitt', () => {
  const full: [number, number] = [3, 3e22];

  it('bleibt beim Verschieben gleich breit und innerhalb der Übersicht', () => {
    const moved = centerWindow([1e6, 1e9], 1, full);
    expect(moved[0]).toBeCloseTo(3, 6);
    expect(Math.log10(moved[1] / moved[0])).toBeCloseTo(3, 9);
  });

  it('zoomt um die Mitte', () => {
    const [a, b] = zoomWindow([1e6, 1e8], 0.5, full);
    expect(a).toBeCloseTo(10 ** 6.5, 0);
    expect(b).toBeCloseTo(10 ** 7.5, 0);
  });

  it('gibt jeder Dekade 110 px und behält den Arbeitspunkt im Bild', () => {
    expect(fitWindow([1e6, 1e9], 1000)).toEqual([1e6, 1e9]);
    const [a, b] = fitWindow([1e6, 1e12], 330, 2e6);
    expect(Math.log10(b / a)).toBeCloseTo(3, 9);
    expect(a).toBeCloseTo(1e6, 3);
    expect(b).toBeGreaterThan(2e6);
  });
});

describe('Zeiger und Tasten', () => {
  const scale = scaleLog([1, 1000], [0, 300]);

  it('rundet auf drei Ziffern und bleibt in der Skala', () => {
    expect(valueAt(scale, 100)).toBe(10);
    expect(valueAt(scale, 101)).toBe(10.2);
    expect(valueAt(scale, 9999)).toBe(1000);
  });

  it('geht mit Pfeilen in kleinen, mit Umschalt in großen Schritten', () => {
    const small = valueAfterKey(scale, 10, { key: 'ArrowRight', shiftKey: false }) as number;
    const big = valueAfterKey(scale, 10, { key: 'ArrowRight', shiftKey: true }) as number;
    expect(small).toBeGreaterThan(10);
    expect(big).toBeGreaterThan(small);
    expect(valueAfterKey(scale, 10, { key: 'Home', shiftKey: false })).toBe(1);
    expect(valueAfterKey(scale, 10, { key: 'Tab', shiftKey: false })).toBeNull();
  });

  it('bleibt bei grober Rundung nicht hängen und dreht bei umgekehrter Skala nicht um', () => {
    const coarse = scaleLinear([0, 10], [0, 1000]);
    expect(valueAfterKey(coarse, 5, { key: 'ArrowRight', shiftKey: false }, Math.round)).toBe(6);
    const reversed = scaleLinear([0, 100], [500, 0]);
    expect(valueAfterKey(reversed, 50, { key: 'ArrowRight', shiftKey: false })).toBe(51);
  });
});

describe('Geordnete Farben', () => {
  it('nimmt bei vier Stufen genau die vier Tokens', () => {
    expect(orderedColors(4)).toEqual([1, 2, 3, 4].map((n) => `var(--color-step-${n})`));
  });

  it('mischt dazwischen und liefert immer die gewünschte Zahl', () => {
    for (const count of [1, 2, 3, 6]) expect(new Set(orderedColors(count)).size).toBe(count);
  });
});
