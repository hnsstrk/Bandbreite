<script lang="ts">
  /** Was der Empfänger auf der Abtastlinie misst: ein Balken je Träger. */
  import { scaleLinear } from 'd3-scale';
  import { Axis, INITIAL_WIDTH, Plot, plotFrame, shortNumber } from '$lib/components/plot';
  import SceneLabel from './SceneLabel.svelte';

  interface Props {
    /** Nummern der Träger, gezählt vom ausgewerteten */
    offsets: number[];
    /** Betrag des Beitrags je Träger */
    sampled: number[];
  }

  let { offsets, sampled }: Props = $props();

  const HEIGHT = 330;
  /** Unter diesem Betrag gilt ein Beitrag als null. */
  const SILENT = 1e-6;
  const clean = $derived(sampled.every((amplitude, index) => offsets[index] === 0 || amplitude < SILENT));

  let barWidth = $state(INITIAL_WIDTH / 3);
  const bars = $derived(plotFrame(barWidth, { height: HEIGHT, left: 34, right: 4, bottom: 50 }));
  const bx = $derived(scaleLinear([offsets[0] - 0.6, offsets[offsets.length - 1] + 0.6], [bars.left, bars.right]));
  const by = $derived(scaleLinear([0, 1.08], [bars.bottom, bars.top]));
  const barSize = $derived(Math.min(26, ((bars.right - bars.left) / offsets.length) * 0.62));
</script>

<Plot frame={bars} bind:width={barWidth}>
  <Axis
    scale={by}
    side="left"
    format={(v) => shortNumber(v)}
    values={[0, 0.5, 1]}
    title="Gemessen auf der Abtastlinie"
  />
  <Axis
    scale={bx}
    side="bottom"
    format={(v) => shortNumber(v)}
    values={offsets}
    title="Beitrag des Trägers"
    grid={false}
  />
  {#each offsets as center, index (center)}
    <rect
      x={bx(center) - barSize / 2}
      y={by(sampled[index])}
      width={barSize}
      height={bars.bottom - by(sampled[index])}
      class="bar-{Math.min(Math.abs(center), 2)}"
    />
  {/each}
  <SceneLabel x={bars.right} y={bars.top + 12} anchor="end" tone="strong">
    {clean ? 'alle anderen 0' : 'Nachbarn stören'}
  </SceneLabel>
</Plot>

<style>
  .bar-0 {
    fill: var(--color-series-1);
  }

  .bar-1 {
    fill: var(--color-series-2);
  }

  .bar-2 {
    fill: var(--color-rest);
  }
</style>
