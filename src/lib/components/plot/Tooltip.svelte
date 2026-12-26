<script lang="ts">
  /**
   * Hinweis am Zeiger, als letztes Kind im `Plot`. Zeigt nie die einzige Angabe:
   * Dieselben Werte stehen in der Wertetabelle.
   */
  import { getPlotContext } from './frame.svelte';
  import Label from './Label.svelte';
  import { measureText } from './measureText.svelte';

  interface Props {
    /** Bezugspunkt in px */
    x: number;
    y: number;
    title: string;
    lines?: readonly string[];
    /** Graue senkrechte Hilfslinie durch den Bezugspunkt */
    guide?: boolean;
  }

  let { x, y, title, lines = [], guide = false }: Props = $props();

  const LINE = 16;
  const PADDING = 8;
  const OFFSET = 14;

  const plot = getPlotContext();
  const frame = $derived(plot.frame);
  const width = $derived(
    Math.ceil(Math.max(measureText(title, 12, 600), ...lines.map((text) => measureText(text)))) + 2 * PADDING
  );
  const height = $derived((lines.length + 1) * LINE + 2 * PADDING - 4);
  /** Rechts unter dem Zeiger; am Rand links davon */
  const boxX = $derived(x + OFFSET + width <= frame.width ? x + OFFSET : Math.max(0, x - OFFSET - width));
  const boxY = $derived(Math.max(0, Math.min(y + OFFSET, frame.height - height - 1)));
</script>

<g class="tooltip" aria-hidden="true">
  {#if guide}<line x1={x} x2={x} y1={frame.top} y2={frame.bottom} />{/if}
  <rect x={boxX + 0.5} y={boxY + 0.5} {width} {height} rx="2" />
  <text x={boxX + PADDING} y={boxY + PADDING + 11} class="title"><Label text={title} /></text>
  {#each lines as text, i (i)}
    <text x={boxX + PADDING} y={boxY + PADDING + 11 + (i + 1) * LINE}><Label {text} /></text>
  {/each}
</g>

<style>
  .tooltip {
    pointer-events: none;
  }

  line {
    stroke: var(--color-line-strong);
  }

  rect {
    fill: var(--color-surface);
    stroke: var(--color-line-strong);
  }

  .title {
    font-weight: 600;
    fill: var(--color-ink);
  }
</style>
