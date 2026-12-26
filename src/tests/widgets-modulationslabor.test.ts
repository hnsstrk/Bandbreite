// @vitest-environment node
/**
 * Modulationslabor und die übrigen Signal-Widgets: Rechenmodelle und Aufbau.
 *
 * Referenz: Proakis/Salehi, Digital Communications, 5. Aufl., Kap. 3.4 und 4.2 —
 * BPSK braucht E_b/N₀ = 10,5 dB für eine Bitfehlerrate von 10⁻⁶, kohärente ASK
 * und FSK 3 dB mehr.
 */
import { describe, it, expect } from 'vitest';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
// @ts-expect-error – jsdom ist nur als Laufzeit-Abhängigkeit der Testumgebung vorhanden (keine Typen)
import { JSDOM } from 'jsdom';
import CarsonCalculator from '$lib/components/widgets/CarsonCalculator.svelte';
import ModulationVisualizer from '$lib/components/widgets/ModulationVisualizer.svelte';
import {
  coChannelCells,
  hexCenter,
  reuseRatio,
  CLUSTER_OPTIONS
} from '$lib/components/widgets/CellReuseModel';
import {
  SYMBOLS_PER_SLOT,
  duplexSegments,
  slotPattern,
  specialSlotSymbols
} from '$lib/components/widgets/FddTddModel';
import {
  SPREADING_LIMITS,
  densityRange,
  spreadingAt
} from '$lib/components/widgets/InverseSquareModel';
import {
  BIT_SEQUENCE,
  basebandAt,
  bitsPerSymbol,
  closestPair,
  decide,
  decisionBoundaries,
  isDigital,
  labBitErrorRate,
  labRequiredSnrDb,
  labWaveform,
  noiseTrack,
  symbolBits,
  symbolDensityDb,
  symbolPoints
} from '$lib/components/widgets/ModulationLabModel';
import {
  MODULATION_CHOICES,
  formatRate,
  formatSymbolRate
} from '$lib/components/widgets/ModulationOptions';
import { crosstalkDb, sampledAmplitudes, targetCarrier } from '$lib/components/widgets/OfdmModel';
import { noiseSigmaFromSnrDb, type WaveformParams } from '$lib/utils/modulationMath';

const PARAMS: WaveformParams = {
  carrierHz: 45_000,
  messageHz: 3_000,
  amDepth: 0.6,
  deviationHz: 9_000,
  phaseDeviationRad: 1.5
};
const KINDS = MODULATION_CHOICES.map((choice) => choice.id);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mount(component: Component<any>, props: Record<string, unknown> = {}): HTMLElement {
  const { body } = render(component, { props });
  return new JSDOM(`<div id="root">${body}</div>`).window.document.getElementById(
    'root'
  ) as HTMLElement;
}

describe('Modulationslabor: Symbole', () => {
  it('liest die Bitfolge fortlaufend und umlaufend', () => {
    expect(symbolBits('bpsk', 0)).toBe(BIT_SEQUENCE[0]);
    expect(symbolBits('bpsk', BIT_SEQUENCE.length)).toBe(BIT_SEQUENCE[0]);
    expect(symbolBits('qpsk', 1)).toBe(BIT_SEQUENCE.slice(2, 4));
    expect(symbolBits('qam64', 1)).toHaveLength(6);
  });

  it.each(KINDS.filter(isDigital))('%s: mittlere Symbolleistung ist 1', (kind) => {
    const points = symbolPoints(kind);
    if (points.length === 0) {
      const { i, q } = basebandAt(kind, 1e-4, PARAMS);
      expect(Math.hypot(i, q)).toBeCloseTo(1, 12);
      return;
    }
    expect(points).toHaveLength(2 ** bitsPerSymbol(kind));
    const mean = points.reduce((sum, p) => sum + p.i ** 2 + p.q ** 2, 0) / points.length;
    expect(mean).toBeCloseTo(1, 10);
  });

  it('der Entscheider findet jedes Symbol, auch dicht an der Grenze', () => {
    for (const kind of ['ask', 'bpsk', 'qpsk', 'psk8', 'qam16', 'qam64'] as const) {
      const points = symbolPoints(kind);
      const reach = (closestPair(points)?.distance ?? 0) * 0.49;
      for (const point of points) {
        expect(decide(points, { i: point.i + reach, q: point.q })).toBe(point.index);
      }
    }
  });

  it('zählt die Entscheidungsgrenzen', () => {
    expect(decisionBoundaries('bpsk', 2)).toHaveLength(1);
    expect(decisionBoundaries('qpsk', 2)).toHaveLength(2);
    expect(decisionBoundaries('psk8', 2)).toHaveLength(8);
    expect(decisionBoundaries('qam16', 2)).toHaveLength(6);
    expect(decisionBoundaries('qam64', 2)).toHaveLength(14);
  });
});

describe('Modulationslabor: Hüllkurve, Rauschen und Spektrum', () => {
  it('AM bleibt auf der I-Achse, FM und PM auf dem Einheitskreis', () => {
    for (let k = 0; k < 20; k += 1) {
      const timeS = k / 60_000;
      expect(basebandAt('am', timeS, PARAMS).q).toBe(0);
      for (const kind of ['fm', 'pm', 'fsk'] as const) {
        const { i, q } = basebandAt(kind, timeS, PARAMS);
        expect(Math.hypot(i, q)).toBeCloseTo(1, 12);
      }
    }
    // Scheitel der Nachricht nach einer Viertelperiode: 1 + m
    expect(basebandAt('am', 1 / 12_000, PARAMS).i).toBeCloseTo(1.6, 12);
  });

  it('ohne Rauschen ist das Empfangssignal der modulierte Träger', () => {
    const wave = labWaveform('am', PARAMS, 1 / 3_000, 601, () => ({ i: 0, q: 0 }));
    expect(wave.received[0]).toBeCloseTo(1, 12);
    expect(Math.max(...wave.received)).toBeLessThanOrEqual(1.6 + 1e-9);
  });

  it('Rauschen hat in Symbolmitte die Streuung der Punktwolke', () => {
    const symbols = 4000;
    const noise = noiseTrack(1, 10, 7, symbols);
    const values = Array.from({ length: symbols }, (_, k) => noise(k + 0.5));
    const variance = values.reduce((sum, v) => sum + v.i ** 2 + v.q ** 2, 0) / (2 * symbols);
    expect(Math.sqrt(variance) / noiseSigmaFromSnrDb(10)).toBeCloseTo(1, 1);
  });

  it('das Spektrum der Rechtecksymbole hat Nullstellen im Abstand der Symbolrate', () => {
    expect(symbolDensityDb('qpsk', 0, PARAMS)).toBeCloseTo(0, 10);
    // Erste Nebenkeule des si²: −13,3 dB bei 1,43·R_s
    expect(symbolDensityDb('qpsk', 1.43 * 3_000, PARAMS)).toBeCloseTo(-13.26, 1);
    for (const k of [1, 2, -3]) {
      expect(symbolDensityDb('qpsk', k * 3_000, PARAMS)).toBeLessThan(-60);
    }
    // FSK: zwei Buckel bei ±Hub
    expect(symbolDensityDb('fsk', 9_000, PARAMS)).toBeCloseTo(-3.01, 1);
  });
});

describe('Modulationslabor: Fehlerrate', () => {
  it('nennt den nötigen Störabstand für 10⁻⁶', () => {
    expect(labRequiredSnrDb('bpsk')).toBeCloseTo(10.5, 1);
    for (const kind of ['qpsk', 'ask', 'fsk'] as const) {
      expect(labRequiredSnrDb(kind)).toBeCloseTo(13.5, 1);
    }
  });

  it.each(KINDS.filter(isDigital))(
    '%s erreicht dort 10⁻⁶ und fällt mit dem Störabstand',
    (kind) => {
      const needed = labRequiredSnrDb(kind);
      expect(Math.log10(labBitErrorRate(kind, needed))).toBeCloseTo(-6, 1);
      expect(labBitErrorRate(kind, needed + 1)).toBeLessThan(labBitErrorRate(kind, needed));
    }
  );

  it('schreibt Raten als Zehnerpotenz mit Komma', () => {
    expect(formatRate(0.0012)).toBe('1,2·10⁻³');
    expect(formatRate(1e-12)).toBe('1,0·10⁻¹²');
    expect(formatRate(0)).toBe('0');
    expect(formatSymbolRate(3000)).toBe('3,0 kBd');
  });
});

describe('Weitere Modelle', () => {
  it('OFDM: auf der eigenen Mitte stört kein Nachbar, bei halbem Abstand schon', () => {
    const exact = sampledAmplitudes(6, 0);
    expect(exact[targetCarrier(6)]).toBe(1);
    expect(crosstalkDb(6, 0)).toBe(-Infinity);
    // Ein Nachbar, δ = 0,5: beide Beträge sind sinc(0,5), also 0 dB.
    expect(crosstalkDb(2, -0.5)).toBeCloseTo(0, 10);
    expect(crosstalkDb(6, 0.1)).toBeLessThan(crosstalkDb(6, 0.2));
  });

  it('Kugelausbreitung: Die Achse enthält die Gerade bei jeder Einstellung', () => {
    const { txPowerW, gainDbi, distanceM } = SPREADING_LIMITS;
    for (const p of [txPowerW.min, 1, txPowerW.max]) {
      for (const g of [gainDbi.min, gainDbi.max]) {
        const near = spreadingAt(p, g, distanceM.min);
        const far = spreadingAt(p, g, distanceM.max);
        const [low, high] = densityRange(near.eirpW);
        expect(near.densityWPerM2).toBeLessThanOrEqual(high);
        expect(far.densityWPerM2).toBeGreaterThanOrEqual(low);
      }
    }
  });

  it('Zellraster: alle sechs Gleichkanalnachbarn liegen im Abstand D', () => {
    for (const { n, i, j } of CLUSTER_OPTIONS) {
      const cells = coChannelCells(i, j);
      expect(new Set(cells.map((cell) => `${cell.q}:${cell.r}`)).size).toBe(6);
      for (const cell of cells) {
        const { x, y } = hexCenter(cell.q, cell.r, 1);
        expect(Math.hypot(x, y)).toBeCloseTo(reuseRatio(n), 10);
      }
    }
  });

  it('TDD: Zwischen Downlink und Uplink bleibt genau die Schutzzeit frei', () => {
    for (const guard of [1, 2, 6]) {
      const special = specialSlotSymbols(guard);
      expect(special.dl + special.guard + special.ul).toBe(SYMBOLS_PER_SLOT);
      const segments = duplexSegments(slotPattern(3, 1), guard);
      const lastDown = segments.filter((segment) => segment.direction === 'dl').at(-1);
      const firstUp = segments.find((segment) => segment.direction === 'ul');
      expect((firstUp?.from ?? 0) - (lastDown?.to ?? 0)).toBeCloseTo(guard / SYMBOLS_PER_SLOT, 12);
    }
  });
});

describe('Aufbau der Widgets im Kapitel Modulation', () => {
  const labels = (root: HTMLElement) =>
    [...root.querySelectorAll('label')].map((l) => l.textContent?.trim() ?? '');

  it('der Modulationsgrad steht nur bei AM zur Wahl', () => {
    for (const kind of KINDS) {
      const found = labels(mount(ModulationVisualizer, { initialKind: kind })).some((label) =>
        label.startsWith('Modulationsgrad')
      );
      expect(found, kind).toBe(kind === 'am');
    }
  });

  it.each(KINDS)(
    '%s: Bild, Wertetabelle, gewählte Schaltfläche, keine rohen Formelzeichen',
    (kind) => {
      const root = mount(ModulationVisualizer, { initialKind: kind });
      expect(root.querySelector('svg')).not.toBeNull();
      expect(root.querySelector('details table')).not.toBeNull();
      expect(root.querySelectorAll('button[aria-pressed="true"]')).toHaveLength(1);
      expect(root.textContent).not.toMatch(/[A-Za-zα-ω]_[A-Za-z0-9]/);
      expect(root.textContent).not.toMatch(/NaN|undefined|Infinity/);
    }
  );

  it('der Carson-Rechner nennt 180 kHz für UKW und trägt eine Überschrift', () => {
    const root = mount(CarsonCalculator);
    expect(root.querySelector('h3')?.textContent).toContain('Carson');
    expect(root.textContent).toContain('180,00 kHz');
    expect(root.textContent).not.toMatch(/f_max/);
  });
});
