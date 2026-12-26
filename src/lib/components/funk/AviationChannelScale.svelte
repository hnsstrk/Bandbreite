<script lang="ts">
  /**
   * Kanalraster des VHF-Flugfunks über 100 kHz: oben die 25-kHz-Kanäle, darunter
   * die 8,33-kHz-Kanäle, beide als Kästen um ihre wirkliche Mittenfrequenz.
   * Drei schmale Kanäle treten an die Stelle eines breiten, ihre Namen sind aber
   * nicht ihre Frequenzen.
   */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Cursor, INITIAL_WIDTH, Plot, plotFrame } from '$lib/components/plot';
  import { VHF_SPACING_25_HZ } from '$lib/data/aviationBands';
  import { formatFixed } from '$lib/utils/formatting';

  interface Props {
    /** Ganzzahliger MHz-Anteil, z. B. 118. */
    megahertz: number;
    /** Aktuell gewählte Kanalbezeichnung, z. B. „118.010". */
    selected?: string;
    /** Kanäle des dargestellten Abschnitts. */
    channels: { designator: string; frequencyHz: number; spacingHz: number }[];
  }

  let { megahertz, selected, channels }: Props = $props();

  const TICK_COUNT = 4;
  const BOX_HEIGHT = 40;
  const TITLE_HEIGHT = 24;
  const ROW_HEIGHT = BOX_HEIGHT + TITLE_HEIGHT + 8;
  const GAP = 1;

  const baseHz = $derived(megahertz * 1e6);
  const rows = $derived([
    { title: 'Kanäle mit 25 kHz Abstand', items: channels.filter((c) => c.spacingHz === VHF_SPACING_25_HZ) },
    { title: 'Kanäle mit 8,33 kHz Abstand', items: channels.filter((c) => c.spacingHz !== VHF_SPACING_25_HZ) }
  ]);
  const active = $derived(channels.find((channel) => channel.designator === selected));

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 2 * ROW_HEIGHT + 34, left: 4, right: 4, top: 0, bottom: 34 }));
  /** Vom linken Rand des ersten 25-kHz-Kanals bis hinter den letzten 8,33-kHz-Kanal */
  const x = $derived(
    scaleLinear(
      [baseHz - VHF_SPACING_25_HZ / 2, baseHz + (TICK_COUNT - 1 / 6) * VHF_SPACING_25_HZ],
      [frame.left, frame.right]
    )
  );
  const ticks = $derived(Array.from({ length: TICK_COUNT }, (_, index) => baseHz + index * VHF_SPACING_25_HZ));
  const megahertzText = (hz: number, decimals: number) => `${formatFixed(hz / 1e6, decimals)} MHz`;
</script>

<Plot {frame} bind:width>
  <Axis scale={x} side="bottom" values={ticks} format={(hz) => megahertzText(hz, 3)} />
  {#each rows as row, index (row.title)}
    {@const top = index * ROW_HEIGHT + TITLE_HEIGHT}
    <text x={frame.left} y={top - 8} class="title">{row.title}</text>
    {#each row.items as channel (channel.designator)}
      {@const half = index === 0 ? VHF_SPACING_25_HZ / 2 : VHF_SPACING_25_HZ / 6}
      {@const x0 = x(channel.frequencyHz - half) + GAP}
      {@const x1 = x(channel.frequencyHz + half) - GAP}
      <rect
        x={x0}
        y={top}
        width={x1 - x0}
        height={BOX_HEIGHT}
        class="box"
        class:box--active={channel.designator === selected}
      />
      <text
        x={(x0 + x1) / 2}
        y={top + BOX_HEIGHT / 2 + 4}
        text-anchor="middle"
        class="name"
        class:name--active={channel.designator === selected}
      >
        {index === 0 || !frame.compact ? channel.designator : channel.designator.slice(-3)}
      </text>
    {/each}
  {/each}
  {#if active}
    <Cursor
      scale={x}
      value={active.frequencyHz}
      label="Mittenfrequenz"
      format={(hz) => megahertzText(hz, 6)}
      top={(active.spacingHz === VHF_SPACING_25_HZ ? 0 : ROW_HEIGHT) + TITLE_HEIGHT + BOX_HEIGHT}
      readonly
    />
  {/if}
</Plot>

<style>
  .title {
    font-size: 13px;
    font-weight: 600;
    fill: var(--color-ink);
  }

  .box {
    fill: var(--color-elevated);
    stroke: var(--color-line-strong);
  }

  .box--active {
    fill: var(--color-brand-soft);
    stroke: var(--color-brand);
    stroke-width: 2;
  }

  .name {
    font-variant-numeric: tabular-nums;
    fill: var(--color-ink);
  }

  .name--active {
    font-weight: 600;
    fill: var(--color-brand);
  }
</style>
