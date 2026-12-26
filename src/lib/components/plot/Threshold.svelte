<script lang="ts">
  /**
   * Schwelle oder Grenzwert: gestrichelte Linie mit Name und Wert am Ende. Der Name einer
   * senkrechten Schwelle weicht der Linie des `Cursor` auf die andere Seite aus; geht das
   * nicht, setzt die Linie am Namen aus.
   */
  import { getPlotContext } from './frame.svelte';
  import Label from './Label.svelte';
  import { boxesAlong, nameSide } from './labels';
  import { measureText } from './measureText.svelte';
  import type { PlotScale } from './ticks';

  interface Props {
    scale: PlotScale;
    value: number;
    /** Name mit Wert, z. B. „Empfindlichkeit −90 dBm" */
    label: string;
    /** Achse, zu der der Wert gehört: `y` = waagerechte Linie */
    axis?: 'x' | 'y';
    /** Text unter statt über der Linie (bzw. links statt rechts davon) */
    flip?: boolean;
    color?: string;
  }

  let { scale, value, label, axis = 'y', flip = false, color = 'var(--color-ink)' }: Props = $props();

  const plot = getPlotContext();
  const frame = $derived(plot.frame);
  const at = $derived(scale(value));
  const visible = $derived(
    axis === 'y' ? at >= frame.top && at <= frame.bottom : at >= frame.left && at <= frame.right
  );
  const size = $derived(measureText(label, 12, 500));
  const side = $derived(nameSide(at, size, [frame.left, frame.width], plot.cursors, flip));
  const anchor = $derived(axis === 'y' || side.toLeft ? 'end' : 'start');
  const x0 = $derived(axis === 'y' ? frame.right - 2 - size : side.x0);
  const textX = $derived(anchor === 'end' ? x0 + size : x0);
  const textY = $derived(axis === 'y' ? at + (flip ? 15 : -6) : frame.top + 12);
  const box = $derived({ x0, x1: x0 + size, y0: textY - 12, y1: textY + 4 });

  const uid = $props.id();
  plot.occupy(uid, () => {
    if (!visible) return [];
    const [from, to] =
      axis === 'y'
        ? [
            { x: frame.left, y: at },
            { x: frame.right, y: at }
          ]
        : [
            { x: at, y: frame.top },
            { x: at, y: frame.bottom }
          ];
    return [...boxesAlong([from, to]), box];
  });
  plot.occupyNames(uid, () => (visible ? [box] : []));
</script>

{#if visible}
  {#if axis === 'y'}
    <line x1={frame.left} x2={frame.right} y1={at} y2={at} stroke={color} />
  {:else}
    <line x1={at} x2={at} y1={frame.top} y2={frame.bottom} stroke={color} />
  {/if}
  <text x={textX} y={textY} text-anchor={anchor}><Label text={label} /></text>
{/if}

<style>
  line {
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }

  text {
    font-weight: 500;
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 3;
    paint-order: stroke;
  }
</style>
