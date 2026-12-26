/**
 * Zeichenfläche eines Diagramms in echten CSS-Pixeln.
 *
 * Eine Einheit im SVG ist ein Pixel auf dem Schirm; es gibt keinen `viewBox`.
 */
import { getContext, onDestroy, setContext, untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { clamp } from '$lib/utils/handlers';
import type { Box } from './labels';

/** Diagrammart → Höhe als Anteil der Breite, kleinste und größte Höhe in px */
const KINDS = {
  /** Kurven über einer Achse */
  curve: { ratio: 0.42, min: 280, max: 560 },
  /** Punktwolke mit Namen */
  scatter: { ratio: 0.46, min: 420, max: 680 },
  /** Szene mit Boden und Himmel, Ablaufbild */
  scene: { ratio: 0.34, min: 240, max: 460 },
  /** Quadrat: Richtdiagramm, Zeigerbild, Konstellation */
  square: { ratio: 1, min: 280, max: 480 }
} as const;

export type PlotKind = keyof typeof KINDS;

export interface PlotMargin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PlotFrame {
  /** Größe des SVG */
  width: number;
  height: number;
  /** Kanten der Zeichenfläche: linke, rechte, obere, untere Koordinate */
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** Enge Fassung: kurze Namen, keine Zweitangaben */
  compact: boolean;
}

/** Unterhalb dieser Breite gilt die enge Fassung. */
export const COMPACT_BELOW = 700;
/** Startbreite, bis die echte Breite gemessen ist (Vorabrendern) */
export const INITIAL_WIDTH = 900;
/** Kein Diagramm ist höher als dieser Anteil des Fensters, solange die Mindesthöhe bleibt. */
const MAX_WINDOW_SHARE = 0.7;

export interface PlotFrameOptions extends Partial<PlotMargin> {
  /** Diagrammart; bestimmt die Höhe */
  kind?: PlotKind;
  /** Feste Höhe in px statt der Höhe nach Art (Reihenbilder: Summe der Reihen) */
  height?: number;
}

/** Vorgabe: Platz für Achsentitel oben, eine Zeile Achsenwerte unten */
const DEFAULT_MARGIN: PlotMargin = { top: 28, right: 16, bottom: 32, left: 56 };

/** Fensterhöhe; unbegrenzt, bis ein `Plot` im Browser steht */
let viewportHeight = $state(Infinity);

/** Merkt sich die Fensterhöhe. Ruft `Plot` beim Einhängen und bei Größenänderung auf. */
export function updateViewportHeight(): void {
  viewportHeight = window.innerHeight;
}

/** Höhe nach Diagrammart; `windowHeight` begrenzt auf 70 % des Fensters. */
export function plotHeight(kind: PlotKind, width: number, windowHeight = Infinity): number {
  const { ratio, min, max } = KINDS[kind];
  const wanted = clamp(width * ratio, min, max);
  return Math.round(Math.max(min, Math.min(wanted, windowHeight * MAX_WINDOW_SHARE)));
}

/** Rechnet aus gemessener Breite, Art und Rand die Zeichenfläche. In `$derived` aufrufen. */
export function plotFrame(width: number, options: PlotFrameOptions = {}): PlotFrame {
  const { kind = 'curve', height, ...margin } = options;
  const { top, right, bottom, left } = { ...DEFAULT_MARGIN, ...margin };
  const total = height ?? plotHeight(kind, width, viewportHeight);
  return {
    width,
    height: total,
    left,
    right: Math.max(left + 1, width - right),
    top,
    bottom: Math.max(top + 1, total - bottom),
    compact: width < COMPACT_BELOW
  };
}

const KEY = Symbol('plot');

/** Was die Bausteine in einem `Plot` voneinander wissen */
export class PlotContext {
  #read: () => PlotFrame;
  /** Belegter Bereich der Wertfahne unter der Achse; Achsenwerte weichen ihr */
  flag = $state.raw<{ x0: number; x1: number } | null>(null);
  /** Namen, an denen die Linie des `Cursor` aussetzt */
  readonly #names = new SvelteMap<string, () => Box[]>();
  /** Von Kurven, Schwellen und Marken belegte Kästen; Punktnamen weichen ihnen aus */
  readonly #occupied = new SvelteMap<string, () => Box[]>();

  /** Lage der Ableselinien (`Cursor`) in px; Namen von Schwellen weichen ihnen aus */
  readonly #cursors = new SvelteMap<string, () => number | undefined>();

  constructor(read: () => PlotFrame) {
    this.#read = read;
  }

  get frame(): PlotFrame {
    return this.#read();
  }

  get curves(): Box[] {
    return [...this.#occupied.values()].flatMap((read) => read());
  }

  get names(): Box[] {
    return [...this.#names.values()].flatMap((read) => read());
  }

  get cursors(): number[] {
    return [...this.#cursors.values()].map((read) => read()).filter((at) => at !== undefined);
  }

  /**
   * Meldet belegte Kästen an, beim Aufbau der Komponente aufrufen. Ohne `$effect`,
   * damit die Namen schon im vorgerenderten Bild ausweichen.
   */
  occupy(id: string, read: () => Box[]): void {
    this.#register(this.#occupied, id, read);
  }

  /** Meldet Namen an, an denen die Linie des `Cursor` aussetzt. */
  occupyNames(id: string, read: () => Box[]): void {
    this.#register(this.#names, id, read);
  }

  /** Meldet die Lage einer Ableselinie an; `undefined`, solange sie nicht zu sehen ist. */
  trackCursor(id: string, read: () => number | undefined): void {
    this.#register(this.#cursors, id, read);
  }

  #register<T>(map: SvelteMap<string, () => T>, id: string, read: () => T): void {
    untrack(() => map.set(id, read));
    onDestroy(() => map.delete(id));
  }
}

export function setPlotContext(read: () => PlotFrame): void {
  setContext(KEY, new PlotContext(read));
}

/** Nur innerhalb eines `Plot` aufrufen. `frame` ist reaktiv. */
export function getPlotContext(): PlotContext {
  return getContext<PlotContext>(KEY);
}
