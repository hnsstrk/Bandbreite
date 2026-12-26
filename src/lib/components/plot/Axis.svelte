<script lang="ts">
  /**
   * Achse mit Gitter, Marken und Titel — linear oder logarithmisch, je nach Skala.
   *
   * Beschriftet wird nur, was mit Abstand passt. Der Titel steht waagerecht:
   * über der senkrechten Achse, bei der waagerechten in der linken Randspalte
   * (zu schmal: rechts unter den Werten).
   */
  import { getPlotContext } from './frame.svelte';
  import Label from './Label.svelte';
  import { measureText } from './measureText.svelte';
  import { axisTicks, isLogScale, type PlotScale, type Tick } from './ticks';

  interface Props {
    scale: PlotScale;
    side: 'bottom' | 'top' | 'left' | 'right';
    format: (value: number) => string;
    /** Größe und Einheit, z. B. „Dämpfung (dB)" */
    title?: string;
    /** Gitterlinien an den Hauptmarken */
    grid?: boolean;
    /** Eigene Marken statt der automatischen */
    values?: readonly number[];
    /** Lage der Achslinie in px, wenn sie nicht am Rand der Zeichenfläche liegt */
    at?: number;
    /** Senkrechte Linien in px, denen die Werte ausweichen */
    cuts?: readonly number[];
  }

  let { scale, side, format, title, grid = true, values, at: place, cuts = [] }: Props = $props();

  const plot = getPlotContext();
  const frame = $derived(plot.frame);
  const vertical = $derived(side === 'left' || side === 'right');
  /** Richtung nach außen */
  const out = $derived(side === 'left' || side === 'top' ? -1 : 1);
  const edge = $derived(place ?? frame[side]);
  const log = $derived(isLogScale(scale));
  const ticks = $derived(axisTicks(scale, format, { vertical, values, bounds: [frame.left - 6, frame.width - 2] }));
  /** Fett hebt die Dekade gegen 2 bis 9 ab; ohne diese bleibt der Text grau. */
  const strong = $derived(log && ticks.some((tick) => !tick.major));
  /** Halbe Pixel halten 1-px-Linien scharf. */
  const sharp = (value: number) => Math.round(value) + 0.5;

  /** Steht die Wertfahne des `Cursor` oder eine Linie auf diesem Achsenwert, entfällt er. */
  function covered(tick: Tick): boolean {
    if (!tick.label) return false;
    const size = measureText(tick.label, 12, 600);
    const start = tick.anchor === 'start' ? tick.at : tick.anchor === 'end' ? tick.at - size : tick.at - size / 2;
    const hits = (x0: number, x1: number) => start < x1 + 4 && start + size > x0 - 4;
    const flag = side === 'bottom' && place === undefined ? plot.flag : null;
    return cuts.some((cut) => hits(cut, cut)) || (flag !== null && hits(flag.x0, flag.x1));
  }

  const textRow = $derived(side === 'top' ? edge - 10 : edge + 20);
  const titlePlace = $derived.by(() => {
    if (!title) return null;
    if (side === 'left') return { x: 0, y: frame.top - 12, anchor: 'start' as const };
    if (side === 'right') return { x: frame.width, y: frame.top - 12, anchor: 'end' as const };
    const first = ticks.find((tick) => tick.label);
    const reach = first
      ? first.at - (first.anchor === 'middle' ? measureText(first.label ?? '', 12, 600) / 2 : 0)
      : frame.left;
    const fits = measureText(title, 12, 500) + 8 <= Math.min(reach, frame.left + 6);
    return fits
      ? { x: 0, y: textRow, anchor: 'start' as const }
      : { x: frame.right, y: textRow + out * 17, anchor: 'end' as const };
  });
</script>

<g class="axis" aria-hidden="true">
  {#each ticks as tick (tick.value)}
    {@const at = sharp(tick.at)}
    {@const mark = out * (tick.major ? (log ? 7 : 5) : 4)}
    {#if vertical}
      {#if grid && tick.major}
        <line x1={frame.left} x2={frame.right} y1={at} y2={at} class="grid" />
      {/if}
      {#if log}<line x1={edge} x2={edge + mark} y1={at} y2={at} class="mark" />{/if}
      {#if tick.label}
        <text
          x={edge + out * (log ? 10 : 8)}
          y={tick.at + 4}
          text-anchor={side === 'left' ? 'end' : 'start'}
          class:major={strong && tick.major}>{tick.label}</text
        >
      {/if}
    {:else}
      {#if grid && tick.major}
        <line x1={at} x2={at} y1={frame.top} y2={frame.bottom} class="grid" />
      {/if}
      <line x1={at} x2={at} y1={edge} y2={edge + mark} class="mark" />
      {#if tick.label && !covered(tick)}
        <text x={tick.at} y={textRow} text-anchor={tick.anchor} class:major={strong && tick.major}>{tick.label}</text>
      {/if}
    {/if}
  {/each}
  {#if vertical}
    <line x1={sharp(edge)} x2={sharp(edge)} y1={scale.range()[0]} y2={scale.range()[1]} class="mark" />
  {:else}
    <line x1={frame.left} x2={frame.right} y1={sharp(edge)} y2={sharp(edge)} class="mark" />
  {/if}
  {#if title && titlePlace}
    <text x={titlePlace.x} y={titlePlace.y} text-anchor={titlePlace.anchor} class="title"><Label text={title} /></text>
  {/if}
</g>

<style>
  .grid {
    stroke: var(--color-grid);
  }

  .mark {
    stroke: var(--color-axis);
  }

  .major {
    font-weight: 600;
    fill: var(--color-ink);
  }

  .title {
    font-weight: 500;
    fill: var(--color-ink);
  }
</style>
