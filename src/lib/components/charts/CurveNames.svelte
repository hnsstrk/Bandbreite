<script lang="ts">
  /** Namen neben Kurven statt an ihrem Ende. Innerhalb von `Plot`, vor `Marks`. */
  import { getPlotContext, measureText, type PlotScale, type SeriesLine } from '$lib/components/plot';
  import { boxesAlong } from '$lib/components/plot/labels';
  import { placeCurveNames } from './curveNames';

  interface Props {
    x: PlotScale;
    y: PlotScale;
    /** Alle Kurven des Diagramms: Ihnen weichen die Namen aus. */
    lines: readonly SeriesLine[];
    /** `at`: gewünschter Anfang des Namens in Einheiten der x-Skala */
    names: readonly { id: string; text: string; at: number }[];
  }

  let { x, y, lines, names }: Props = $props();

  const uid = $props.id();
  const plot = getPlotContext();

  const placed = $derived.by(() => {
    const { left, right, top, bottom } = plot.frame;
    const curves = lines.map(({ id, points }) => ({ id, points: points.map((p) => ({ x: x(p.x), y: y(p.y) })) }));
    const obstacles = curves.flatMap(({ points }) => boxesAlong(points));
    return placeCurveNames(
      names.map(({ id, text, at }) => ({
        id,
        text,
        x: x(at),
        width: measureText(text, 12, 600),
        points: curves.find((curve) => curve.id === id)?.points ?? []
      })),
      { x0: left + 4, x1: right, y0: top, y1: bottom },
      obstacles
    );
  });

  plot.occupy(uid, () => placed.map(({ box }) => box));
  plot.occupyNames(uid, () => placed.map(({ box }) => box));
</script>

{#each placed as name (name.id)}
  <text x={name.x} y={name.y}>{name.text}</text>
{/each}

<style>
  text {
    font-size: 12px;
    font-weight: 600;
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 3;
    paint-order: stroke;
  }
</style>
