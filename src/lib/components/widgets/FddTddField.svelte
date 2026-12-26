<script lang="ts">
  /**
   * Zeit-Frequenz-Feld eines Duplexverfahrens: Zeit nach rechts, Frequenz nach
   * oben, Farbe für die Richtung. FDD und TDD nutzen dieselbe Zeichnung.
   */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Dimension, INITIAL_WIDTH, Plot, SERIES, plotFrame, shortNumber } from '$lib/components/plot';

  /** Belegte Fläche: Zeit in ms, Frequenz in MHz */
  export interface FieldBlock {
    direction: 'dl' | 'ul';
    fromMs: number;
    toMs: number;
    minMhz: number;
    maxMhz: number;
    text?: string;
  }

  interface Props {
    title: string;
    blocks: FieldBlock[];
    /** Sichtbare Zeit in ms */
    durationMs: number;
    /** Bandgrenzen, die an der Frequenzachse stehen */
    edgesMhz: number[];
    /** Maßlinie zwischen zwei Frequenzen */
    spacing?: { from: number; to: number; label: string };
    /** Buchstaben über den Zeitschlitzen, Dauer eines Schlitzes in ms */
    slots?: { names: string[]; slotMs: number };
  }

  let { title, blocks, durationMs, edgesMhz, spacing, slots }: Props = $props();

  const HEIGHT = 300;
  const PAD_SHARE = 0.1;
  /** Platz für fünfstellige Bandgrenzen; in beiden Feldern gleich, damit die Zeitachsen fluchten */
  const LEFT = 58;
  const COLOR = { dl: SERIES[0], ul: SERIES[1] };

  let width = $state(INITIAL_WIDTH / 2);
  const frame = $derived(plotFrame(width, { height: HEIGHT, top: 56, left: LEFT, right: 72, bottom: 50 }));
  const low = $derived(Math.min(...edgesMhz));
  const high = $derived(Math.max(...edgesMhz));
  const pad = $derived((high - low) * PAD_SHARE);
  const x = $derived(scaleLinear([0, durationMs], [frame.left, frame.right]));
  const y = $derived(scaleLinear([low - pad, high + pad], [frame.bottom, frame.top]));
</script>

<Plot {frame} bind:width>
  <text x="0" y="14" class="title">{title}</text>
  <Axis scale={y} side="left" format={(v) => shortNumber(v, 4)} values={edgesMhz} title="MHz" grid={false} />
  <Axis scale={x} side="bottom" format={(v) => shortNumber(v)} title="Zeit in ms" grid={false} />
  {#each blocks as block, i (i)}
    <rect
      x={x(block.fromMs)}
      y={y(block.maxMhz)}
      width={x(block.toMs) - x(block.fromMs) - 1}
      height={y(block.minMhz) - y(block.maxMhz)}
      fill={COLOR[block.direction]}
    />
    {#if block.text}
      <text x={x(block.fromMs) + 10} y={(y(block.minMhz) + y(block.maxMhz)) / 2 + 4} class="inside">{block.text}</text>
    {/if}
  {/each}
  {#if slots}
    {#each slots.names as name, i (i)}
      <text x={x((i + 0.5) * slots.slotMs)} y={frame.top + 4} text-anchor="middle" class="slot">{name}</text>
    {/each}
  {/if}
  {#if spacing}
    <Dimension axis="y" from={y(spacing.from)} to={y(spacing.to)} at={frame.right + 10} label={spacing.label} />
  {/if}
</Plot>

<style>
  .title {
    font-size: 13px;
    font-weight: 600;
    fill: var(--color-ink);
  }

  .inside {
    font-weight: 600;
    fill: var(--color-surface);
  }

  .slot {
    font-weight: 600;
    fill: var(--color-ink);
  }
</style>
