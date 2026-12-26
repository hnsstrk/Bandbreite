/** Textplatzierung ohne Überschneidung: Namen an Punkten und an Kurvenenden. */
import { measureText } from './measureText.svelte';

/** Kasten in Pixeln */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export type LabelSide = 'right' | 'left' | 'above' | 'below';

export interface LabelItem {
  id: string;
  /** Mittelpunkt der Marke */
  x: number;
  y: number;
  text: string;
  /** Zweite Angabe hinter dem Namen, grau; entfällt zuerst, wenn es eng wird */
  detail?: string;
  /** Höhere Werte werden zuerst gesetzt */
  priority?: number;
  /** Halbmesser der Marke in px */
  r?: number;
  /** Halbe Breite, wenn die Marke ein Balken ist; `r` ist dann seine halbe Höhe */
  halfWidth?: number;
  /** Längste Führungslinie für diesen Namen; Vorgabe ist `leader` aus den Optionen */
  leader?: number;
}

export interface PlacedLabel {
  id: string;
  text: string;
  detail?: string;
  /** Linker Rand und Grundlinie des Textes */
  x: number;
  y: number;
  /** Führungslinie von der Marke zum Text, wenn der Text absteht */
  leader?: { x1: number; y1: number; x2: number; y2: number };
}

export interface PlaceOptions {
  /** Fläche, in der Texte stehen dürfen */
  bounds: Box;
  /** Belegte Kästen: weder Text noch Führungslinie darf hinein */
  obstacles?: readonly Box[];
  /** Kurven: Text weicht aus, eine Führungslinie darf sie kreuzen */
  curves?: readonly Box[];
  /** Reihenfolge der Seiten */
  sides?: readonly LabelSide[];
  /** Längste Führungslinie in px; 0 schaltet Führungslinien ab */
  leader?: number;
}

const SIZE = 12;
const WEIGHT = 500;
const LINE_HEIGHT = 16;
/** Höhe der Schrift über und unter der Grundlinie */
const ASCENT = 12;
const DETAIL_GAP = 6;
const PADDING = 2;
const CORNER_GAP = 4;
/** Eine Balkenkante ist gerade und braucht mehr Luft zum Namen als ein Punkt. */
const BAR_GAP = 2;
const DEFAULT_SIDES: LabelSide[] = ['right', 'left', 'above', 'below'];
/** Richtungen schräg nach rechts oben, links oben, rechts unten, links unten */
const CORNERS = [
  [1, -1],
  [-1, -1],
  [1, 1],
  [-1, 1]
];
const LEADER_STEP = 14;
export const MAX_LEADER = 116;
const DEFAULT_RADIUS = 4;

const overlaps = (a: Box, b: Box, pad = 0): boolean =>
  a.x0 - pad < b.x1 && a.x1 + pad > b.x0 && a.y0 - pad < b.y1 && a.y1 + pad > b.y0;

const inside = (box: Box, bounds: Box): boolean =>
  box.x0 >= bounds.x0 && box.x1 <= bounds.x1 && box.y0 >= bounds.y0 && box.y1 <= bounds.y1;

/** Kästen entlang eines Linienzugs, damit Namen nicht auf der Kurve stehen. */
export function boxesAlong(points: readonly { x: number; y: number }[]): Box[] {
  const STEP = 6;
  const HALF = 2;
  const boxes: Box[] = [];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (!Number.isFinite(length)) continue;
    const parts = Math.max(1, Math.ceil(length / STEP));
    for (let k = 0; k <= parts; k++) {
      const x = a.x + ((b.x - a.x) * k) / parts;
      const y = a.y + ((b.y - a.y) * k) / parts;
      boxes.push({ x0: x - HALF, y0: y - HALF, x1: x + HALF, y1: y + HALF });
    }
  }
  return boxes;
}

/** Freie Stücke zwischen `from` und `to`, wenn senkrechte Linien mit Abstand `margin` hindurchgehen. */
export function freeSpans(
  from: number,
  to: number,
  lines: readonly number[],
  margin: number
): [number, number][] {
  const inner = lines.filter((line) => line > from && line < to).sort((a, b) => a - b);
  const starts = [from, ...inner.map((line) => line + margin)];
  return starts.map((start, i) => [start, i < inner.length ? inner[i] - margin : to]);
}

/** Breite von Name und Zweitangabe */
export function labelWidth(text: string, detail?: string): number {
  return measureText(text, SIZE, WEIGHT) + (detail ? DETAIL_GAP + measureText(detail, SIZE) : 0);
}

/** So weit ragt ein Balken seitlich über seinen Halbmesser hinaus. */
const sideReach = ({ halfWidth = 0, r = DEFAULT_RADIUS }: LabelItem): number =>
  Math.max(0, halfWidth - r);

function boxAt(side: LabelSide, item: LabelItem, width: number, distance: number): Box {
  const { x, y } = item;
  const aside = distance + sideReach(item) + (item.halfWidth === undefined ? 0 : BAR_GAP);
  const x0 = side === 'right' ? x + aside : side === 'left' ? x - aside - width : x - width / 2;
  const y0 =
    side === 'above'
      ? y - distance - LINE_HEIGHT
      : side === 'below'
        ? y + distance
        : y - LINE_HEIGHT / 2;
  return { x0, y0, x1: x0 + width, y1: y0 + LINE_HEIGHT };
}

/** Schneidet die Führungslinie einen Kasten? Stichproben alle paar Pixel genügen. */
function crosses(line: NonNullable<PlacedLabel['leader']>, boxes: readonly Box[]): boolean {
  const steps = Math.ceil(Math.hypot(line.x2 - line.x1, line.y2 - line.y1) / 4);
  for (let i = 1; i < steps; i++) {
    const x = line.x1 + ((line.x2 - line.x1) * i) / steps;
    const y = line.y1 + ((line.y2 - line.y1) * i) / steps;
    if (boxes.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1)) return true;
  }
  return false;
}

/**
 * Setzt jeden Namen neben seine Marke: rechts, links, darüber, darunter, schräg, zuletzt
 * mit Führungslinie. Passt nichts, bleibt der Name weg und steht in `hidden`.
 */
export function placeLabels(
  items: readonly LabelItem[],
  options: PlaceOptions
): { placed: PlacedLabel[]; hidden: LabelItem[] } {
  const {
    bounds,
    obstacles = [],
    curves = [],
    sides = DEFAULT_SIDES,
    leader = MAX_LEADER
  } = options;
  const marks = items.map((item) => {
    const { x, y, r = DEFAULT_RADIUS } = item;
    const reach = r + sideReach(item);
    return { x0: x - reach, y0: y - r, x1: x + reach, y1: y + r };
  });
  const taken: Box[] = [...obstacles, ...curves, ...marks];
  const texts: Box[] = [...obstacles];
  const placed: PlacedLabel[] = [];
  const hidden: LabelItem[] = [];

  const free = (box: Box) =>
    inside(box, bounds) && !taken.some((other) => overlaps(box, other, PADDING));

  const attempt = (item: LabelItem, detail: string | undefined): PlacedLabel | null => {
    const width = labelWidth(item.text, detail);
    const near = (item.r ?? DEFAULT_RADIUS) + PADDING + 2;
    const accept = (box: Box, line?: PlacedLabel['leader']): PlacedLabel => {
      taken.push(box);
      texts.push(box);
      return {
        id: item.id,
        text: item.text,
        detail,
        x: box.x0,
        y: box.y0 + ASCENT,
        leader: line
      };
    };
    for (const side of sides) {
      const box = boxAt(side, item, width, near);
      if (free(box)) return accept(box);
    }
    // Schräg daneben: an einer Kurve ist eine der Ecken fast immer frei. An einem Balken
    // steht der Name stattdessen darüber oder darunter, bündig mit einem Ende.
    const half = item.halfWidth;
    const lift = half === undefined ? CORNER_GAP : near;
    for (const [dx, dy] of CORNERS) {
      const x0 =
        half === undefined
          ? item.x + (dx > 0 ? near : -near - width)
          : item.x + (dx > 0 ? -half : half - width);
      const y0 = item.y + (dy > 0 ? lift : -lift - LINE_HEIGHT);
      const box = { x0, y0, x1: x0 + width, y1: y0 + LINE_HEIGHT };
      if (free(box)) return accept(box);
    }
    for (let reach = near + LEADER_STEP; reach <= (item.leader ?? leader); reach += LEADER_STEP) {
      for (const [dx, dy] of [...CORNERS, [0, -1], [0, 1]]) {
        const tipX = item.x + dx * reach * 0.7;
        const tipY = item.y + dy * reach * (dx === 0 ? 1 : 0.7);
        const x0 = dx > 0 ? tipX + 3 : dx < 0 ? tipX - 3 - width : tipX - width / 2;
        const y0 = dx === 0 ? (dy < 0 ? tipY - LINE_HEIGHT : tipY) : tipY - LINE_HEIGHT / 2;
        const box = { x0, y0, x1: x0 + width, y1: y0 + LINE_HEIGHT };
        const line = { x1: item.x, y1: item.y, x2: tipX, y2: tipY };
        if (free(box) && !crosses(line, texts)) return accept(box, line);
      }
    }
    return null;
  };

  const order = [...items].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
  for (const item of order) {
    const label = (item.detail && attempt(item, item.detail)) || attempt(item, undefined);
    if (label) placed.push(label);
    else hidden.push(item);
  }
  return { placed, hidden };
}

/**
 * Rückt Werte auf einer Achse auseinander, bis jeder `gap` Abstand hat, und bleibt
 * dabei so nah wie möglich an den Ausgangswerten. Reihenfolge der Ausgabe = Eingabe.
 */
export function spreadPositions(
  positions: readonly number[],
  gap: number,
  min: number,
  max: number
): number[] {
  // Bei Platzmangel schrumpft der Abstand, statt über den Rand zu laufen.
  const step = positions.length > 1 ? Math.min(gap, (max - min) / (positions.length - 1)) : gap;
  const order = positions.map((_, index) => index).sort((a, b) => positions[a] - positions[b]);
  // Gruppen verschmelzen, bis sich keine zwei mehr zu nah kommen.
  const groups: { center: number; members: number[] }[] = [];
  const start = (g: { center: number; members: number[] }) => {
    const span = (g.members.length - 1) * step;
    return Math.min(Math.max(g.center - span / 2, min), max - span);
  };
  for (const index of order) {
    groups.push({ center: positions[index], members: [index] });
    while (groups.length > 1) {
      const last = groups[groups.length - 1];
      const before = groups[groups.length - 2];
      if (start(last) - (start(before) + (before.members.length - 1) * step) >= step - 1e-6) break;
      const members = [...before.members, ...last.members];
      const sum = members.reduce((total, member) => total + positions[member], 0);
      groups.splice(-2, 2, { center: sum / members.length, members });
    }
  }
  const result: number[] = new Array(positions.length);
  for (const group of groups) {
    const first = start(group);
    group.members.forEach((member, i) => (result[member] = first + i * step));
  }
  return result;
}

/** Abstand eines Namens zu seiner senkrechten Linie */
const NAME_GAP = 6;
/** So nah darf die Linie des `Cursor` seitlich an einen Namen */
const LINE_MARGIN = 3;

const isHit = (at: number, x0: number, x1: number) =>
  x0 - LINE_MARGIN < at && x1 + LINE_MARGIN > at;

/** Senkrechte Linie von `y0` bis `y1`, die an jedem Namen auf ihrem Weg aussetzt */
export function lineAround(at: number, y0: number, y1: number, names: readonly Box[]): string {
  const gaps = names
    .filter((box) => isHit(at, box.x0, box.x1) && box.y1 > y0 && box.y0 < y1)
    .sort((a, b) => a.y0 - b.y0);
  let path = '';
  let from = y0;
  for (const gap of gaps) {
    if (gap.y0 > from) path += `M${at} ${from}V${gap.y0}`;
    from = Math.max(from, gap.y1);
  }
  return from < y1 ? `${path}M${at} ${from}V${y1}` : path;
}

/**
 * Seite für den Namen einer senkrechten Linie bei `at`: die gewünschte, solange er dort
 * passt und keine Ableselinie ihn trifft, sonst die andere. Geht beides nicht, bleibt er
 * auf der ersten Seite mit Platz; die Ableselinie setzt dann an ihm aus.
 */
export function nameSide(
  at: number,
  width: number,
  bounds: readonly [number, number],
  cursors: readonly number[],
  flip = false
): { x0: number; toLeft: boolean } {
  const right = { x0: at + NAME_GAP, toLeft: false };
  const left = { x0: at - NAME_GAP - width, toLeft: true };
  const sides = flip ? [left, right] : [right, left];
  const fitting = sides.filter(({ x0 }) => x0 >= bounds[0] && x0 + width <= bounds[1]);
  const isFree = ({ x0 }: { x0: number }) =>
    !cursors.some((cursor) => isHit(cursor, x0, x0 + width));
  return fitting.find(isFree) ?? fitting[0] ?? sides[0];
}
