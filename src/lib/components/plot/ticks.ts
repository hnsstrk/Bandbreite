/** Achsenmarken mit Beschriftung, die sich nicht berührt. */
import { scaleLinear } from 'd3-scale';
import { measureText } from './measureText.svelte';

/** Skala aus `d3-scale` (`scaleLinear`, `scaleLog`), Wertebereich in Pixeln */
export interface PlotScale {
  (value: number): number;
  invert(pixel: number): number;
  domain(): number[];
  range(): number[];
  ticks(count?: number): number[];
  /** Nur logarithmische Skalen haben eine Basis. */
  base?: unknown;
}

export interface Tick {
  value: number;
  /** Pixelposition */
  at: number;
  /** Dekade (log) bzw. jede Marke (linear): bekommt Gitterlinie und lange Marke */
  major: boolean;
  /** Fehlt, wenn kein Platz ist */
  label?: string;
  /** Verankerung; am Rand der Achse rückt der Text nach innen */
  anchor: 'start' | 'middle' | 'end';
}

export interface TickOptions {
  /** Senkrechte Achse: der Abstand zählt in der Höhe */
  vertical?: boolean;
  /** Mindestabstand zwischen zwei Beschriftungen in px */
  gap?: number;
  /** Äußerste Pixel, die ein Text berühren darf (nur waagerecht) */
  bounds?: readonly [number, number];
  /** Eigene Werte statt der automatischen */
  values?: readonly number[];
  size?: number;
}

const DECADE_STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
/** Reihenfolge, in der Marken einer Dekade ihren Text bekommen */
const LABEL_STEPS = [1, 2, 5];
/** Unter so vielen Dekaden bekommen auch 3, 4, 6 und 7 einen Text. */
const NARROW_DECADES = 1.6;
/** Unter so vielen Dekaden reichen 1 bis 9 nicht: Dann stehen runde Werte in gleichen Schritten. */
const LINEAR_BELOW_DECADES = 0.8;
/**
 * Unter so vielen Pixeln je Dekade entfallen die Marken 2 bis 9, und nur jede dritte
 * Dekade bekommt einen Text: Dann steht an jeder Beschriftung eine neue Vorsilbe.
 */
const MIN_MINOR_DECADE = 60;
const SPARSE_LABEL_DECADES = 3;
const LINE_HEIGHT = 16;
/** Gewünschter Abstand der Marken auf linearen Achsen in px */
const LINEAR_SPACING = { vertical: 44, horizontal: 90 };
const EPSILON = 1e-9;

export const isLogScale = (scale: PlotScale): boolean => typeof scale.base === 'function';

const isDecade = (value: number): boolean => {
  const exponent = Math.log10(value);
  return Math.abs(exponent - Math.round(exponent)) < EPSILON;
};

function logValues([a, b]: [number, number]): { value: number; step: number }[] {
  const result: { value: number; step: number }[] = [];
  for (let e = Math.floor(Math.log10(a)); e <= Math.ceil(Math.log10(b)); e++) {
    for (const step of DECADE_STEPS) {
      const value = Number(`${step}e${e}`);
      if (value >= a * (1 - EPSILON) && value <= b * (1 + EPSILON)) result.push({ value, step });
    }
  }
  return result;
}

/**
 * Marken einer Achse. Logarithmisch: jede Dekade und 2 bis 9; Text für 1, dann 2,
 * dann 5, solange der Abstand reicht; bei Enge jede dritte Dekade. Linear: runde Werte.
 */
export function axisTicks(
  scale: PlotScale,
  format: (value: number) => string,
  options: TickOptions = {}
): Tick[] {
  const { vertical = false, values, size = 12, bounds = [-Infinity, Infinity] } = options;
  const gap = options.gap ?? (vertical ? 4 : 14);
  const ends = scale.domain();
  const domain: [number, number] = [Math.min(...ends), Math.max(...ends)];
  const range = scale.range();
  const length = Math.abs(range[range.length - 1] - range[0]);

  let marks: { value: number; step: number }[];
  let steps: number[] = [1];
  let sparse = false;
  if (values) {
    marks = values
      .filter((v) => v >= domain[0] - EPSILON && v <= domain[1] * (1 + EPSILON) + EPSILON)
      .map((value) => ({ value, step: 1 }));
  } else if (isLogScale(scale)) {
    const decades = Math.log10(domain[1] / domain[0]);
    if (decades < LINEAR_BELOW_DECADES) {
      const values = scaleLinear(domain, [0, 1]).ticks(
        Math.round(length / LINEAR_SPACING.horizontal)
      );
      marks = values.map((value) => ({ value, step: isDecade(value) ? 1 : 2 }));
      steps = [1, 2];
    } else {
      sparse = length / decades < MIN_MINOR_DECADE;
      marks = logValues(domain).filter(({ step }) => step === 1 || !sparse);
      steps = decades < NARROW_DECADES ? [...LABEL_STEPS, 3, 4, 6, 7] : LABEL_STEPS;
    }
  } else {
    const spacing = vertical ? LINEAR_SPACING.vertical : LINEAR_SPACING.horizontal;
    marks = scale
      .ticks(Math.max(2, Math.round(length / spacing)))
      .map((value) => ({ value, step: 1 }));
  }

  const ticks = marks.map(({ value, step }): Tick & { step: number } => ({
    value,
    step,
    at: scale(value),
    major: step === 1,
    anchor: 'middle'
  }));
  const taken: [number, number][] = [];
  for (const step of steps) {
    for (const tick of ticks) {
      if (tick.step !== step) continue;
      if (sparse && Math.round(Math.log10(tick.value)) % SPARSE_LABEL_DECADES !== 0) continue;
      const label = format(tick.value);
      const extent = vertical ? LINE_HEIGHT : measureText(label, size, 600);
      let start = tick.at - extent / 2;
      if (!vertical && start < bounds[0]) {
        tick.anchor = 'start';
        start = tick.at;
      } else if (!vertical && start + extent > bounds[1]) {
        tick.anchor = 'end';
        start = tick.at - extent;
      }
      const end = start + extent;
      if (taken.some(([u, v]) => start < v + gap && end > u - gap)) continue;
      taken.push([start, end]);
      tick.label = label;
    }
  }
  return ticks.map(({ step: _step, ...tick }) => tick);
}
