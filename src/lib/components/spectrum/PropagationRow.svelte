<script lang="ts">
  /** Ausbreitungsart unter der ITU-Reihe: farbige Linie und Wort, im `Plot` zu zeichnen. */
  import { freeSpans, getPlotContext, measureText, type PlotScale } from '$lib/components/plot';
  import { PROPAGATION, PROPAGATION_SPANS } from './spectrumData';

  interface Props {
    scale: PlotScale;
    /** Oberkante in px */
    y: number;
    active: number;
  }

  let { scale, y, active }: Props = $props();

  const LINE_GAP = 4;
  const plot = getPlotContext();

  const spans = $derived.by(() => {
    const [min, max] = scale.domain();
    return PROPAGATION_SPANS.filter(({ from, to }) => to > min && from < max).map(({ mode, from, to }) => {
      const x0 = scale(Math.max(from, min));
      const x1 = scale(Math.min(to, max)) - 2;
      const { name, short, colors } = PROPAGATION[mode];
      const free = freeSpans(x0, x1, [scale(active)], LINE_GAP);
      const label = [name, short]
        .map((text) => ({ text, span: free.find(([a, b]) => b - a >= measureText(text) + 2) }))
        .find(({ span }) => span);
      return { mode, x0, width: Math.max(1, x1 - x0), colors, text: label?.text, textX: label?.span?.[0] };
    });
  });
</script>

{#if !plot.frame.compact}<text x={0} y={y + 18} class="head">Ausbreitung</text>{/if}
{#each spans as { mode, x0, width, colors, text, textX } (mode)}
  <rect x={x0} {y} {width} height={2} style:fill={colors[0]} />
  <rect x={x0} y={y + 2} {width} height={2} style:fill={colors[1]} />
  {#if text}<text x={textX} y={y + 18}>{text}</text>{/if}
{/each}

<style>
  .head {
    font-size: 13px;
    font-weight: 500;
    fill: var(--color-ink);
  }
</style>
