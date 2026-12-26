<script lang="ts">
  /** Lupe auf eine Spitze des Filterausgangs in dB: Breite 1/B und erster Nebenzipfel. */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Dimension, INITIAL_WIDTH, Plot, SERIES, Series, plotFrame } from '$lib/components/plot';
  import { formatDistance, formatLocaleNumber } from '$lib/utils/formatting';
  import { FIRST_SIDELOBE_AT, FIRST_SIDELOBE_DB, matchedFilterDb } from './PulseCompressionModel';
  import SceneLabel from './SceneLabel.svelte';

  interface Props {
    /** Entfernung, die 1/B entspricht, in m */
    cellM: number;
    /** B·τ */
    timeBandwidth: number;
  }

  let { cellM, timeBandwidth }: Props = $props();

  /** Halbe Breite der Lupe in Vielfachen von 1/B */
  const HALF_SPAN = 3.5;
  const FLOOR_DB = -30;
  const WIDTH_LEVEL_DB = -4;
  const STEPS = 420;
  /** Ab diesem B·τ sieht der Filterausgang aus wie die si-Funktion. */
  const SIDELOBE_FROM = 10;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 290, left: 38, right: 12, top: 60, bottom: 50 }));
  const x = $derived(scaleLinear([-HALF_SPAN * cellM, HALF_SPAN * cellM], [frame.left, frame.right]));
  const y = $derived(scaleLinear([FLOOR_DB, 0], [frame.bottom, frame.top]));
  const lines = $derived([
    {
      id: 'filter',
      color: SERIES[0],
      points: Array.from({ length: STEPS + 1 }, (_, i) => {
        const u = (i / STEPS) * 2 * HALF_SPAN - HALF_SPAN;
        return { x: u * cellM, y: matchedFilterDb(u, FLOOR_DB, timeBandwidth) };
      })
    }
  ]);
  const cell = $derived(formatDistance(cellM, cellM < 100 ? 1 : 0));
</script>

<Plot {frame} bind:width aria-hidden="true">
  <SceneLabel x={0} y={14} tone="title">Lupe: eine Spitze in dB</SceneLabel>
  <Axis scale={x} side="bottom" format={(v) => formatLocaleNumber(v, { maxFrac: 1 })} title="Abstand vom Ziel (m)" />
  <Axis scale={y} side="left" values={[0, -10, -20, -30]} format={(v) => formatLocaleNumber(v)} />
  <Series {x} {y} {lines} />
  {#if timeBandwidth >= SIDELOBE_FROM}
    <Dimension
      from={x(-0.5 * cellM)}
      to={x(0.5 * cellM)}
      at={y(WIDTH_LEVEL_DB)}
      label={`1/B: ${cell}`}
      color="var(--color-ink)"
    />
    <SceneLabel x={x(FIRST_SIDELOBE_AT * cellM) - 8} y={y(FIRST_SIDELOBE_DB) - 8} tone="strong">
      {formatLocaleNumber(FIRST_SIDELOBE_DB, { maxFrac: 1 })} dB
    </SceneLabel>
  {/if}
</Plot>
