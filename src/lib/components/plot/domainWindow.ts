/** Ausschnitt einer logarithmischen Achse: begrenzen, verschieben, weiten. */
import { clamp } from '$lib/utils/handlers';

export type Domain = [from: number, to: number];

/** Eine Frequenzachse hat mindestens so viele Pixel je Dekade. */
export const MIN_PX_PER_DECADE = 110;

const decades = ([a, b]: Domain) => Math.log10(b / a);

/** Ausschnitt mit Mitte (geometrisch) und Breite in Dekaden, ganz innerhalb von `full`. */
function around(center: number, width: number, full: Domain): Domain {
  const half = Math.min(width, decades(full)) / 2;
  const m = clamp(Math.log10(center), Math.log10(full[0]) + half, Math.log10(full[1]) - half);
  return [10 ** (m - half), 10 ** (m + half)];
}

const middle = ([a, b]: Domain) => Math.sqrt(a * b);

/** Schiebt den Ausschnitt so, dass `center` in seiner Mitte liegt. */
export function centerWindow(window: Domain, center: number, full: Domain): Domain {
  return around(center, decades(window), full);
}

/** Weitet (`factor` > 1) oder verengt den Ausschnitt um seine Mitte. */
export function zoomWindow(window: Domain, factor: number, full: Domain): Domain {
  return around(middle(window), decades(window) * factor, full);
}

/**
 * Verengt den Ausschnitt, bis die Achse lesbar bleibt (110 px je Dekade). Der
 * Arbeitspunkt bleibt dabei im Bild, wenn er vorher darin lag.
 */
export function fitWindow(window: Domain, plotWidth: number, value?: number): Domain {
  const most = plotWidth / MIN_PX_PER_DECADE;
  if (decades(window) <= most) return window;
  const visible = value !== undefined && value >= window[0] && value <= window[1];
  return around(visible ? value : middle(window), most, window);
}
