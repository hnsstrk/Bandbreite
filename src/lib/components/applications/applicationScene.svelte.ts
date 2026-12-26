/** Alles, was das Diagramm der Funkanwendungen zeichnet: Skalen, Balken, Namen, Spuren. */
import { scaleLog } from 'd3-scale';
import { REST, SERIES, laneLayout, plotFrame, shortPower } from '$lib/components/plot';
import { labelWidth, placeLabels, type PlacedLabel } from '$lib/components/plot/labels';
import {
  BAR_HEIGHT,
  barSpan,
  coveredBars,
  placeBars,
  targetsAt,
  type Target
} from './applicationLayout';
import { ENTRIES, POWER_DOMAIN, type Entry } from './applicationModel';
import type { ApplicationView } from './applicationView.svelte';

/** Platz für die Wellenlängen über der Bandreihe */
export const HEAD = 27;
export const BAND_HEIGHT = 24;
/** Abstand des Rahmens um den gewählten Balken */
export const RING = 4;
const FOOT = 32;
const GAP = 12;
const COMPACT_BELOW = 700;
const MARGINS = { wide: { left: 92, right: 72 }, compact: { left: 62, right: 10 } };
const LANES = 6;
const LANE = { height: 20, middle: 9 };
/** Platz für die Überschrift der Spuren, wenn links kein Rand dafür ist */
const LANE_HEAD = 18;
/** Längste Führungslinien in px; graue Namen stehen nur direkt am Balken */
const LEADERS = [190, 116, 0, 0];
/** Kleinstes Verhältnis, ab dem die Spanne bis zum Höchstwert erscheint */
const VISIBLE_SPAN = 1.02;
const POWER_DECADES = Math.round(Math.log10(POWER_DOMAIN[1] / POWER_DOMAIN[0]));

const byId = new Map(ENTRIES.map((entry) => [entry.id, entry]));

interface LaneBar {
  entry: Entry;
  x0: number;
  x1: number;
  y: number;
  labelX?: number;
}

export class ApplicationScene {
  readonly #view: () => ApplicationView;
  readonly #width: () => number;

  constructor(view: () => ApplicationView, width: () => number) {
    this.#view = view;
    this.#width = width;
  }

  readonly base = $derived.by(() => {
    const width = this.#width();
    const margins = width < COMPACT_BELOW ? MARGINS.compact : MARGINS.wide;
    return plotFrame(width, { kind: 'scatter', ...margins });
  });
  readonly x = $derived.by(() => scaleLog(this.#view().shown, [this.base.left, this.base.right]));

  /** Kanten der Leistungsfläche */
  readonly top = HEAD + BAND_HEIGHT + GAP;
  readonly bottom = $derived.by(() => this.top + this.base.height - HEAD - FOOT);
  readonly y = $derived.by(() => scaleLog(POWER_DOMAIN, [this.bottom, this.top]));
  readonly powerMarks = Array.from(
    { length: POWER_DECADES + 1 },
    (_, i) => 10 ** (Math.round(Math.log10(POWER_DOMAIN[0])) + i)
  );

  /** Gewählt, hervorgehoben, übrige; zuletzt, was nicht zur Suche passt */
  #rank(entry: Entry): number {
    const view = this.#view();
    if (entry.id === view.selectedId) return 0;
    if (!view.matches(entry)) return 3;
    return view.highlighted.includes(entry.category) ? 1 : 2;
  }

  isStrong(entry: Entry): boolean {
    return this.#rank(entry) < 2;
  }

  colorOf(entry: Entry): string {
    return SERIES[this.#view().highlighted.indexOf(entry.category)] ?? REST;
  }

  readonly #ordered = $derived.by(() =>
    this.#view().inPlot.toSorted(
      (a, b) => this.#rank(a) - this.#rank(b) || b.to / b.from - a.to / a.from || a.from - b.from
    )
  );
  /** Von unten nach oben gezeichnet; jeder Balken liegt genau auf seinem Wert. */
  readonly bars = $derived.by(() =>
    placeBars(
      this.#ordered.filter((entry) => entry.plotted),
      this.x,
      this.y,
      (entry) => -this.#rank(entry),
      (entry) => entry.id === this.#view().selectedId
    )
  );
  readonly covered = $derived.by(() => coveredBars(this.bars).length);

  readonly #placement = $derived.by(() => {
    const items = this.bars.map(({ entry, x0, x1, y }) => {
      const rank = this.#rank(entry);
      const ring = rank === 0 ? RING : 0;
      const power = `${shortPower(entry.typical!.watt)}${entry.review ? ' ?' : ''}`;
      return {
        id: entry.id,
        x: (x0 + x1) / 2,
        y,
        r: BAR_HEIGHT / 2 + ring,
        halfWidth: (x1 - x0) / 2 + ring,
        text: entry.shortName,
        detail: rank < 2 ? power : undefined,
        priority: -rank,
        leader: LEADERS[rank]
      };
    });
    const { left, right } = this.base;
    return placeLabels(items, {
      bounds: { x0: left + 2, y0: this.top + 2, x1: right, y1: this.bottom - 2 }
    });
  });
  /** Was nicht zur Suche passt, verliert seinen Namen. */
  readonly labels = $derived.by((): (PlacedLabel & { entry: Entry })[] =>
    this.#placement.placed
      .map((label) => ({ ...label, entry: byId.get(label.id)! }))
      .filter(({ entry }) => this.#rank(entry) < 3)
  );

  readonly #lanes = $derived.by(() =>
    laneLayout(
      this.#ordered
        .filter((entry) => !entry.plotted)
        .map(({ id, shortName, from, to }) => ({ id, name: shortName, from, to })),
      this.x,
      LANES
    )
  );
  readonly #laneTop = $derived.by(
    () => this.bottom + GAP + (this.base.compact ? LANE_HEAD : LANE.height / 5)
  );
  readonly laneBars = $derived.by((): LaneBar[] =>
    this.#lanes.bars.map(({ item, lane, labelX }) => {
      const entry = byId.get(item.id)!;
      const [x0, x1] = barSpan(entry, this.x);
      const isLeft = labelX !== undefined && labelX < x0;
      return {
        entry,
        x0,
        x1,
        y: this.#laneTop + lane * LANE.height + LANE.middle,
        labelX: labelX === undefined ? undefined : isLeft ? labelX - 4 : x1 + 6
      };
    })
  );
  readonly laneBottom = $derived.by(() =>
    this.#lanes.bars.length > 0 ? this.#laneTop + this.#lanes.height + 4 : this.bottom
  );
  readonly frame = $derived.by(() => ({
    ...this.base,
    top: HEAD,
    bottom: this.laneBottom,
    height: this.laneBottom + FOOT
  }));

  readonly #targets = $derived.by((): Target[] => {
    const box = (id: string, x0: number, x1: number, y: number): Target => ({
      id,
      x0,
      x1,
      y0: y - BAR_HEIGHT / 2,
      y1: y + BAR_HEIGHT / 2
    });
    return [
      ...[...this.bars.toReversed(), ...this.laneBars].map(({ entry, x0, x1, y }) =>
        box(entry.id, x0, x1, y)
      ),
      ...this.labels.map(({ id, text, detail, x, y }) =>
        box(id, x, x + labelWidth(text, detail), y - BAR_HEIGHT / 2)
      ),
      ...this.laneBars.flatMap(({ entry, labelX, y }) =>
        labelX === undefined ? [] : [box(entry.id, labelX, labelX + labelWidth(entry.shortName), y)]
      )
    ];
  });

  /** Einträge am Zeiger; der oberste oder nächste steht vorn. */
  entriesAt(point: { x: number; y: number }): Entry[] {
    return targetsAt(point, this.#targets).map((id) => byId.get(id)!);
  }

  /** Spanne vom gewählten Balken bis zum Höchstwert, nur bei gleicher Leistungsart */
  readonly reach = $derived.by(() => {
    const bar = this.bars.find(({ entry }) => entry.id === this.#view().selectedId);
    const { typical, max } = bar?.entry ?? {};
    if (!bar || !typical || !max || max.kind !== typical.kind) return null;
    if (max.watt < typical.watt * VISIBLE_SPAN) return null;
    const to = this.y(Math.min(max.watt, POWER_DOMAIN[1]));
    return { x: (bar.x0 + bar.x1) / 2, from: bar.y, to };
  });

  /** Einträge im Bild, die gerade keinen Namen zeigen */
  readonly nameless = $derived.by(
    () =>
      this.#placement.hidden.filter(({ id }) => this.#rank(byId.get(id)!) < 3).length +
      this.#lanes.unlabelled.length +
      this.#lanes.dropped.length
  );
}
