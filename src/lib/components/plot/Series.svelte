<script lang="ts" module>
  export interface SeriesLine {
    id: string;
    /** Punkte in Einheiten der Skalen, nach x geordnet; `NaN` in y unterbricht die Linie */
    points: readonly { x: number; y: number }[];
    /** Name am Ende der Kurve */
    label?: string;
    /** Aus `colors.ts`: `SERIES[i]`, `orderedColors(n)[i]`, `REST`, `MARKER` */
    color: string;
    /** Gestrichelt: Vergleich oder gerechnete Annahme */
    dashed?: boolean;
  }
</script>

<script lang="ts">
  /**
   * Kurven mit Namen am Ende. Alle Kurven eines Diagramms in einen Aufruf geben:
   * Nur dann weichen sich die Namen gegenseitig aus.
   */
  import { line } from 'd3-shape';
  import { getPlotContext } from './frame.svelte';
  import Label from './Label.svelte';
  import { boxesAlong, spreadPositions } from './labels';
  import { measureText } from './measureText.svelte';
  import type { PlotScale } from './ticks';

  interface Props {
    x: PlotScale;
    y: PlotScale;
    lines: readonly SeriesLine[];
  }

  let { x, y, lines }: Props = $props();

  const LABEL_SPACING = 15;
  const LABEL_GAP = 8;

  const uid = $props.id();
  const plot = getPlotContext();
  const frame = $derived(plot.frame);

  const paths = $derived.by(() => {
    const path = line<{ x: number; y: number }>()
      .defined((p) => Number.isFinite(x(p.x)) && Number.isFinite(y(p.y)))
      .x((p) => x(p.x))
      .y((p) => y(p.y));
    return lines.map((entry) => ({ ...entry, d: path(entry.points) ?? '' }));
  });

  const boxes = $derived(lines.flatMap((entry) => boxesAlong(entry.points.map((p) => ({ x: x(p.x), y: y(p.y) })))));
  plot.occupy(uid, () => boxes);

  /** Namen am letzten sichtbaren Punkt jeder Kurve */
  const ends = $derived.by(() => {
    const found = lines.flatMap((entry) => {
      if (!entry.label) return [];
      for (let i = entry.points.length - 1; i >= 0; i--) {
        const px = x(entry.points[i].x);
        const py = y(entry.points[i].y);
        const visible = px <= frame.right + 0.5 && py >= frame.top - 0.5 && py <= frame.bottom + 0.5;
        if (visible) return [{ entry, label: entry.label, px, py }];
      }
      return [];
    });
    const rows = spreadPositions(
      found.map((end) => end.py),
      LABEL_SPACING,
      frame.top + 4,
      frame.bottom - 4
    );
    return found.map((end, i) => {
      const beside = end.px + LABEL_GAP + measureText(end.label, 12, 600) <= frame.width;
      return {
        ...end,
        row: rows[i],
        // Kein Platz rechts: Der Name endet über dem Kurvenende.
        textX: beside ? end.px + LABEL_GAP : frame.right,
        textY: beside ? rows[i] + 4 : rows[i] - 6,
        anchor: beside ? ('start' as const) : ('end' as const),
        joined: beside && Math.abs(rows[i] - end.py) > 3
      };
    });
  });
</script>

<clipPath id="{uid}-clip">
  <rect x={frame.left} y={frame.top} width={frame.right - frame.left} height={frame.bottom - frame.top} />
</clipPath>
<g clip-path="url(#{uid}-clip)">
  {#each paths as { id, d, color, dashed } (id)}
    <path {d} stroke={color} stroke-dasharray={dashed ? '6 4' : undefined} />
  {/each}
</g>
{#each ends as { entry, label, px, py, row, textX, textY, anchor, joined } (entry.id)}
  {#if joined}<line x1={px + 1} y1={py} x2={textX - 2} y2={row} stroke={entry.color} />{/if}
  <text x={textX} y={textY} text-anchor={anchor}><Label text={label} /></text>
{/each}

<style>
  path {
    fill: none;
    stroke-width: 2;
    stroke-linejoin: round;
  }

  text {
    font-weight: 600;
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 3;
    stroke-linejoin: round;
    paint-order: stroke;
  }
</style>
