/**
 * Zustand des Spektrums: Ausschnitt, gewählte Vorgabe und eingeschaltete Reihen.
 * Die Frequenz selbst gehört der Seite.
 */
import { centerWindow, fitWindow, type Domain } from '$lib/components/plot/domainWindow';
import { clamp } from '$lib/utils/handlers';
import { FULL_DOMAIN, START_PRESET, WINDOW_PRESETS, type RowKey } from './spectrumData';

/** Kleinster und größter Ausschnitt in Dekaden */
export const MIN_DECADES = 0.5;
export const MAX_DECADES = 12;
const ZOOM_FACTOR = 2;
/** Breite der Zeichenfläche bis zur ersten Messung */
const INITIAL_PLOT_WIDTH = 800;
const TOLERANCE = 1e-6;

const decades = ([from, to]: Domain): number => Math.log10(to / from);
const contains = ([from, to]: Domain, hz: number): boolean => hz >= from && hz <= to;

/** Weitet oder verengt den Ausschnitt; `anchor` behält dabei seinen Platz im Bild. */
export function zoomAround(window: Domain, width: number, anchor: number): Domain {
  const share = Math.log10(anchor / window[0]) / decades(window);
  const start = clamp(
    Math.log10(anchor) - share * width,
    Math.log10(FULL_DOMAIN[0]),
    Math.log10(FULL_DOMAIN[1]) - width
  );
  return [10 ** start, 10 ** (start + width)];
}

export class SpectrumView {
  /** Breite der Zeichenfläche in px, vom Diagramm gemessen */
  plotWidth = $state(INITIAL_PLOT_WIDTH);
  /** Gewählte Vorgabe; `null` nach Verschieben oder Zoomen */
  presetId = $state<string | null>(START_PRESET.id);
  readonly rows = $state<Record<RowKey, boolean>>({
    itu: true,
    ieee: true,
    nato: true,
    service: true
  });

  #window = $state.raw<Domain>(START_PRESET.window);
  /**
   * Frequenz, um die ein zu breiter Ausschnitt gekürzt wird. Sie folgt der eingestellten
   * Frequenz nur, wenn diese das Bild verlässt: Beim Ziehen darf es nicht mitwandern.
   */
  #anchor = $state<number>();

  /** Sichtbarer Ausschnitt: gekürzt, bis jede Dekade lesbar ist */
  readonly shown: Domain = $derived(fitWindow(this.#window, this.plotWidth, this.#anchor));

  readonly #widest = $derived(
    Math.min(MAX_DECADES, decades(fitWindow(FULL_DOMAIN, this.plotWidth)))
  );
  readonly canZoomIn: boolean = $derived(decades(this.shown) > MIN_DECADES + TOLERANCE);
  readonly canZoomOut: boolean = $derived(decades(this.shown) < this.#widest - TOLERANCE);

  isVisible(hz: number): boolean {
    return contains(this.shown, hz);
  }

  /** Verschiebt den Ausschnitt, z. B. durch Ziehen in der Übersicht. */
  moveTo(window: Domain): void {
    this.#window = window;
    this.presetId = null;
  }

  selectPreset(id: string, hz: number): void {
    const preset = WINDOW_PRESETS.find((entry) => entry.id === id);
    if (!preset) return;
    this.#window = preset.window;
    this.#anchor = hz;
    this.presetId = id;
  }

  /** Holt die Frequenz ins Bild, falls sie außerhalb liegt. */
  follow(hz: number): void {
    if (this.isVisible(hz)) return;
    if (contains(this.#window, hz)) this.#anchor = hz;
    else this.moveTo(centerWindow(this.shown, hz, FULL_DOMAIN));
  }

  zoomIn(hz: number): void {
    this.#zoom(1 / ZOOM_FACTOR, hz);
  }

  zoomOut(hz: number): void {
    this.#zoom(ZOOM_FACTOR, hz);
  }

  toggleRow(key: RowKey): void {
    this.rows[key] = !this.rows[key];
  }

  /** Um die Frequenz herum, wenn sie im Bild ist, sonst um die Mitte. */
  #zoom(factor: number, hz: number): void {
    const [from, to] = this.shown;
    const width = clamp(decades(this.shown) * factor, MIN_DECADES, this.#widest);
    this.moveTo(zoomAround(this.shown, width, this.isVisible(hz) ? hz : Math.sqrt(from * to)));
  }
}
