/**
 * Textbreite in CSS-Pixeln.
 *
 * Bis zum ersten Einhängen eines `Plot` (Vorabrendern, Hydration, Tests) gilt
 * eine feste Schätzung, damit Server und Browser dasselbe zeichnen. Danach misst
 * ein Canvas; wer die Breite in einem `$derived` liest, rechnet dann neu.
 */
import { splitSubscripts } from '$lib/utils/subscript';

/** Geschätzte Zeichenbreite je Pixel Schriftgröße */
const ESTIMATE_PER_PX = 0.56;

let context = $state.raw<CanvasRenderingContext2D | null>(null);
let family = 'sans-serif';
const cache = new Map<string, number>();

/** Schaltet auf echte Messung um. Ruft `Plot` beim Einhängen auf. */
export function enableTextMeasurement(): void {
  if (context) return;
  family = getComputedStyle(document.documentElement).fontFamily || family;
  context = document.createElement('canvas').getContext('2d');
}

export function measureText(source: string, size = 12, weight = 400): number {
  // Der Unterstrich eines Formelzeichens wird nicht gezeichnet, siehe `Label.svelte`.
  const text = splitSubscripts(source)
    .map((part) => part.text + (part.sub ?? ''))
    .join('');
  if (!context) return text.length * size * ESTIMATE_PER_PX;
  const key = `${weight}|${size}|${text}`;
  let width = cache.get(key);
  if (width === undefined) {
    context.font = `${weight} ${size}px ${family}`;
    width = context.measureText(text).width;
    cache.set(key, width);
  }
  return width;
}
