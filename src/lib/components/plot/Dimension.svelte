<script lang="ts">
  /** Maßlinie mit Endstrichen und Maßzahl. Zu kurz für den Text: Er steht daneben. */
  import { getPlotContext } from './frame.svelte';
  import Label from './Label.svelte';
  import { measureText } from './measureText.svelte';

  interface Props {
    /** Anfang und Ende in px, waagerecht (x) oder senkrecht (y) */
    from: number;
    to: number;
    /** Lage quer dazu in px */
    at: number;
    label: string;
    axis?: 'x' | 'y';
    color?: string;
  }

  let { from, to, at, label, axis = 'x', color = 'var(--color-ink-muted)' }: Props = $props();

  const plot = getPlotContext();
  const width = $derived(measureText(label, 12, 500));
  const start = $derived(Math.min(from, to));
  const end = $derived(Math.max(from, to));
  const text = $derived.by((): { x: number; y: number; anchor: 'start' | 'middle' | 'end' } => {
    if (axis === 'y') return { x: at + 7, y: (start + end) / 2 + 4, anchor: 'start' };
    if (end - start >= width + 12) return { x: (start + end) / 2, y: at - 6, anchor: 'middle' };
    if (end + 8 + width <= plot.frame.width) return { x: end + 8, y: at + 4, anchor: 'start' };
    return { x: start - 8, y: at + 4, anchor: 'end' };
  });
  const uid = $props.id();
  plot.occupy(uid, () => {
    const x0 = text.x - (text.anchor === 'start' ? 0 : text.anchor === 'end' ? width : width / 2);
    return [
      { x0, x1: x0 + width, y0: text.y - 12, y1: text.y + 4 },
      axis === 'x' ? { x0: start, x1: end, y0: at - 4, y1: at + 4 } : { x0: at - 4, x1: at + 4, y0: start, y1: end }
    ];
  });
  const path = $derived(
    axis === 'x'
      ? `M${start} ${at}H${end}M${start} ${at - 4}v8M${end} ${at - 4}v8`
      : `M${at} ${start}V${end}M${at - 4} ${start}h8M${at - 4} ${end}h8`
  );
</script>

<path d={path} stroke={color} />
<text x={text.x} y={text.y} text-anchor={text.anchor}><Label text={label} /></text>

<style>
  path {
    fill: none;
  }

  text {
    font-weight: 500;
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 3;
    paint-order: stroke;
  }
</style>
