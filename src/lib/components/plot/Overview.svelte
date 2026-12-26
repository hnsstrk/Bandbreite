<script lang="ts">
  /**
   * Übersicht über den ganzen Bereich mit verschiebbarem Ausschnitt. Darunter
   * öffnet sich der Ausschnitt trapezförmig bis `openTo`, wo die Detailachse beginnt.
   *
   * Ziehen oder Klicken verschiebt, Pfeiltasten auch; Plus und Minus zoomen.
   */
  import type { Band } from './BandRow.svelte';
  import type { Domain } from './domainWindow';
  import { shortFrequencyRange } from './format';
  import { freeSpans } from './labels';
  import { measureText } from './measureText.svelte';
  import type { PlotScale } from './ticks';
  import WindowHandle from './WindowHandle.svelte';

  interface Props {
    /** Skala über den ganzen Bereich */
    scale: PlotScale;
    window: Domain;
    /** Bereiche, z. B. Radiowellen, Infrarot … */
    regions: readonly Band[];
    /** Oberkante in px */
    y: number;
    height?: number;
    /** Reihenname in der linken Randspalte */
    label: string;
    /** Eingestellter Wert */
    active?: number;
    /** y, bei dem der Ausschnitt die volle Breite erreicht */
    openTo?: number;
    range?: (from: number, to: number) => string;
    onchange?: (window: Domain) => void;
  }

  let {
    scale,
    window = $bindable(),
    regions,
    y,
    height = 32,
    label,
    active,
    openTo,
    range = (from, to) => shortFrequencyRange(from, to, 3),
    onchange
  }: Props = $props();

  const PADDING = 6;
  const EDGE_GAP = 4;

  const full = $derived(scale.domain() as Domain);
  const x0 = $derived(scale(window[0]));
  const x1 = $derived(scale(window[1]));
  const bottom = $derived(y + height);
  const baseline = $derived(y + height / 2 + 4.5);

  /** Namen weichen den Fensterkanten und der Marke aus. */
  const cells = $derived(
    regions.map((region) => {
      const from = scale(Math.max(region.from, full[0]));
      const to = scale(Math.min(region.to, full[1])) - 2;
      const lines = [x0, x1, ...(active === undefined ? [] : [scale(active)])];
      const need = measureText(region.name, 12, 600) + PADDING;
      const free = freeSpans(from, to, lines, EDGE_GAP).find(([a, b]) => b - a >= need);
      const current = active !== undefined && active >= region.from && active < region.to;
      return { region, from, to, current, textX: free && free[0] + PADDING / 2 };
    })
  );
</script>

<g>
  <text x={0} y={baseline} class="head">{label}</text>
  {#each cells as { region, from, to, current, textX } (region.id)}
    <g class:current>
      <title>{region.name}: {range(region.from, region.to)}</title>
      <rect x={from} {y} width={Math.max(1, to - from)} {height} class="region" />
      {#if textX !== undefined}<text x={textX} y={baseline} class="name">{region.name}</text>{/if}
    </g>
  {/each}
  {#if active !== undefined}
    <line x1={scale(active)} x2={scale(active)} y1={y - 4} y2={bottom} class="edge" />
    <line x1={scale(active)} x2={scale(active)} y1={y - 4} y2={bottom} class="marker" />
  {/if}
  <WindowHandle
    {scale}
    bind:window
    top={y - EDGE_GAP}
    bottom={openTo === undefined ? bottom + EDGE_GAP : bottom}
    {openTo}
    {range}
    {onchange}
  />
</g>

<style>
  .head {
    font-size: 13px;
    font-weight: 500;
    fill: var(--color-ink);
  }

  .region {
    fill: var(--color-lead);
  }

  .name {
    font-weight: 600;
    fill: var(--color-on-lead);
  }

  .current .region {
    fill: var(--color-brand);
  }

  .current .name {
    fill: var(--color-brand-on);
  }

  .edge {
    stroke: var(--color-surface);
    stroke-width: 5;
  }

  .marker {
    stroke: var(--color-marker);
    stroke-width: 2;
  }
</style>
