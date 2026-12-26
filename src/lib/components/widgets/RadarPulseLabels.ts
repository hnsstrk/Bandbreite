/**
 * Platz für die Beschriftungen „eindeutig bis …“ und „scheinbar …“ im
 * Weg-Zeit-Diagramm. Bei hoher PRF liegen dort viele Linien dicht an dicht;
 * die Texte bekommen eine Unterlage und weichen Zeitmarke und einander aus.
 */

/** Text mit linkem Rand und Grundlinie in px */
export interface PulseLabel {
  x: number;
  y: number;
  width: number;
}

export interface PulseLabelInput {
  left: number;
  right: number;
  bottom: number;
  /** Zeitmarke in px */
  cursorX: number;
  /** Höhe der Linie „eindeutig bis“ */
  limitY: number;
  /** „eindeutig bis“ steht unter statt über seiner Linie */
  limitBelow: boolean;
  limitWidth: number;
  /** Scheinbares Ziel: Fußpunkte und Spitze des gestrichelten Dreiecks */
  apex?: { from: number; to: number; x: number; y: number; width: number };
}

/** Schrifthöhe über und unter der Grundlinie, mit Rand der Unterlage */
export const LABEL_ASCENT = 12;
export const LABEL_DESCENT = 4;
/** Abstand zu Linien und zum Halbmesser der Punkte auf der Zeitmarke */
const GAP = 8;

const crosses = (label: PulseLabel, x: number) =>
  label.x < x + GAP && label.x + label.width > x - GAP;

const overlap = (a: PulseLabel, b: PulseLabel) =>
  a.x < b.x + b.width + GAP &&
  a.x + a.width + GAP > b.x &&
  a.y - LABEL_ASCENT < b.y + LABEL_DESCENT &&
  a.y + LABEL_DESCENT > b.y - LABEL_ASCENT;

export function placePulseLabels(input: PulseLabelInput): {
  limit: PulseLabel;
  apparent?: PulseLabel;
} {
  const { left, right, bottom, cursorX, limitY, limitWidth, apex } = input;
  const limitRow = limitY + (input.limitBelow ? 16 : -6);
  const limits = [right - 4 - limitWidth, left + 6].map((x) => ({
    x,
    y: limitRow,
    width: limitWidth
  }));
  const freeLimits = limits.filter((label) => !crosses(label, cursorX));
  const limitChoices = freeLimits.length ? freeLimits : limits;
  if (!apex) return { limit: limitChoices[0] };

  const { width } = apex;
  const lowest = bottom - LABEL_DESCENT - 2;
  const within = (x: number) => Math.max(left + 4, Math.min(right - 4 - width, x));
  const rows = [
    apex.y - GAP,
    Math.min(apex.y + 4, lowest),
    Math.min(limitY + LABEL_ASCENT + 6, lowest)
  ];
  const columns = [
    apex.x - width / 2,
    apex.to + GAP,
    apex.from - GAP - width,
    cursorX + GAP + 1,
    cursorX - GAP - 1 - width
  ].map(within);

  let best = {
    cost: Infinity,
    limit: limitChoices[0],
    apparent: { x: columns[0], y: rows[0], width }
  };
  for (const limit of limitChoices) {
    for (const y of rows) {
      for (const x of columns) {
        const label = { x, y, width };
        const onLimit = y - LABEL_ASCENT < limitY + 1 && y + LABEL_DESCENT > limitY - 1;
        const onApex =
          x < apex.x + 4 && x + width > apex.x - 4 && y - LABEL_ASCENT < apex.y && y > apex.y;
        const cost =
          (crosses(label, cursorX) ? 1000 : 0) +
          (overlap(label, limit) ? 2000 : 0) +
          (onLimit ? 500 : 0) +
          (onApex ? 300 : 0) +
          Math.abs(x + width / 2 - apex.x) +
          (limit === limitChoices[0] ? 0 : 20);
        if (cost < best.cost) best = { cost, limit, apparent: label };
      }
    }
  }
  return { limit: best.limit, apparent: best.apparent };
}
