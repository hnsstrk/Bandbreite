<script lang="ts">
  /** Lupe auf die Abfrage. Die Achse ist für alle Modi gleich, der Abstand P1–P3 damit vergleichbar. */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Dimension, INITIAL_WIDTH, Plot, REST, SERIES, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';
  import {
    MODE_C_P1_P3_US,
    P1_P2_SPACING_US,
    delayReferenceUs,
    interrogationPulses,
    interrogationSpacingUs,
    type SsrMode
  } from './SsrModel';

  interface Props {
    mode: SsrMode;
    frequency: string;
  }

  let { mode, frequency }: Props = $props();

  const PULSE_HEIGHT = 54;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 226, left: 12, right: 16, top: 84, bottom: 88 }));
  const x = $derived(scaleLinear([-1, MODE_C_P1_P3_US + 2], [frame.left, frame.right]));
  const pulses = $derived(interrogationPulses(mode));
  const spacing = $derived(interrogationSpacingUs(mode));
  const reversal = $derived(x(delayReferenceUs(mode)));
</script>

<Plot {frame} bind:width aria-hidden="true">
  <SceneLabel x={0} y={14} tone="title">Abfrage auf {frequency}</SceneLabel>
  <Axis
    scale={x}
    side="bottom"
    values={[0, 5, 10, 15, 20]}
    format={(v) => formatLocaleNumber(v)}
    title="Zeit ab P1 (µs)"
    grid={false}
  />
  {#each pulses as pulse (pulse.id)}
    <rect
      x={x(pulse.startUs)}
      y={frame.bottom - PULSE_HEIGHT}
      width={x(pulse.widthUs) - x(0)}
      height={PULSE_HEIGHT}
      fill={pulse.kind === 'control' ? REST : SERIES[0]}
      fill-opacity={pulse.kind === 'block' ? 0.25 : 1}
      stroke={pulse.kind === 'block' ? SERIES[0] : 'none'}
    />
    {#if pulse.kind !== 'block'}
      <SceneLabel
        x={x(pulse.startUs + pulse.widthUs / 2)}
        y={frame.bottom - PULSE_HEIGHT - 8}
        anchor="middle"
        tone="strong"
      >
        {pulse.label}
      </SceneLabel>
    {/if}
  {/each}
  {#if mode === 's'}
    <SceneLabel x={reversal + 8} y={frame.bottom - PULSE_HEIGHT - 8} tone="strong">P6 mit 56 Bit</SceneLabel>
    <line x1={reversal} x2={reversal} y1={frame.bottom - PULSE_HEIGHT - 6} y2={frame.bottom} class="reversal" />
    <SceneLabel x={reversal + 8} y={frame.bottom - PULSE_HEIGHT / 2 + 4}>Phasenumkehr: ab hier 128 µs</SceneLabel>
  {:else}
    <Dimension from={x(0)} to={x(spacing)} at={frame.top - 24} label={`P1 bis P3: ${formatLocaleNumber(spacing)} µs`} />
  {/if}
  <SceneLabel x={x(P1_P2_SPACING_US)} y={frame.bottom + 62}>P2 grau: dämpft Nebenkeulen, trägt keinen Code</SceneLabel>
</Plot>

<style>
  .reversal {
    stroke: var(--color-ink);
    stroke-width: 2;
  }
</style>
