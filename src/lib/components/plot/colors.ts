/**
 * Farben der Diagramme als CSS-Werte.
 *
 * Regel: Orange (`MARKER`) ist allein der eingestellte Wert. Kategorien nehmen
 * `SERIES` (höchstens drei), alles Übrige `REST`. Geordnete Reihen — Frequenz,
 * Temperatur, Ordnung — nehmen `orderedColors`.
 */
export const MARKER = 'var(--color-marker)';
export const REST = 'var(--color-rest)';
export const SERIES = [
  'var(--color-series-1)',
  'var(--color-series-2)',
  'var(--color-series-3)'
] as const;

const STEPS = [
  'var(--color-step-1)',
  'var(--color-step-2)',
  'var(--color-step-3)',
  'var(--color-step-4)'
];

/** `count` Blaustufen vom kleinsten zum größten Wert. */
export function orderedColors(count: number): string[] {
  if (count === 1) return [STEPS[2]];
  return Array.from({ length: count }, (_, i) => {
    const position = (i / (count - 1)) * (STEPS.length - 1);
    const lower = Math.floor(position);
    const share = Math.round((position - lower) * 100);
    if (share === 0) return STEPS[lower];
    return `color-mix(in oklab, ${STEPS[lower + 1]} ${share}%, ${STEPS[lower]})`;
  });
}
