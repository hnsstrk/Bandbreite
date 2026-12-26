<script lang="ts">
  /** Referenz- und veränderliches Signal über der Drehung; der Abstand der Maxima ist der Radial. */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Cursor, Dimension, INITIAL_WIDTH, Plot, SERIES, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath, type Point } from './shapes';
  import { signalSample } from './VorModel';

  interface Props {
    radialDeg: number;
    beamDeg: number;
    onchange: (deg: number) => void;
  }

  let { radialDeg, beamDeg, onchange }: Props = $props();

  const AMPLITUDE = 34;
  const REFERENCE_Y = 76;
  const VARIABLE_Y = 192;
  /** Das Maximum der Sinusschwingung liegt eine Viertelumdrehung nach dem Nulldurchgang. */
  const PEAK_TURN = 0.25;
  const SPAN_DEG = 540;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 320, left: 12, right: 18, top: 34, bottom: 54 }));
  const x = $derived(scaleLinear([0, SPAN_DEG], [frame.left, frame.right]));
  const y = (deg: number, phase: number, base: number) => base - signalSample(deg / 360 + PEAK_TURN, phase) * AMPLITUDE;
  const wave = (phase: number, base: number) =>
    linePath(Array.from({ length: SPAN_DEG / 3 + 1 }, (_, i): Point => [x(i * 3), y(i * 3, phase, base)]));
  const degrees = (value: number) => `${formatLocaleNumber(value)}°`;
</script>

<Plot {frame} bind:width>
  <Axis
    scale={x}
    side="bottom"
    values={[0, 90, 180, 270, 360, 450, 540]}
    format={degrees}
    title="Drehung der Keule ab Nord"
    grid={false}
  />
  <line x1={frame.left} x2={frame.right} y1={REFERENCE_Y} y2={REFERENCE_Y} class="zero" />
  <line x1={frame.left} x2={frame.right} y1={VARIABLE_Y} y2={VARIABLE_Y} class="zero" />
  <line x1={x(0)} x2={x(0)} y1={REFERENCE_Y - AMPLITUDE} y2={VARIABLE_Y + AMPLITUDE + 24} class="peak" />
  <line x1={x(radialDeg)} x2={x(radialDeg)} y1={VARIABLE_Y - AMPLITUDE} y2={VARIABLE_Y + AMPLITUDE + 24} class="peak" />
  <path d={wave(0, REFERENCE_Y)} stroke={SERIES[0]} />
  <path d={wave(radialDeg, VARIABLE_Y)} stroke={SERIES[1]} />
  <Cursor
    scale={x}
    value={beamDeg}
    {onchange}
    label="Richtung der Keule"
    format={degrees}
    snap={(v) => Math.min(359, Math.round(v))}
  />
  {#if radialDeg > 0}
    <Dimension from={x(0)} to={x(radialDeg)} at={VARIABLE_Y + AMPLITUDE + 20} label={`Radial ${degrees(radialDeg)}`} />
  {/if}
  <circle cx={x(beamDeg)} cy={y(beamDeg, 0, REFERENCE_Y)} r="5" fill={SERIES[0]} class="dot" />
  <circle cx={x(beamDeg)} cy={y(beamDeg, radialDeg, VARIABLE_Y)} r="5" fill={SERIES[1]} class="dot" />
  <SceneLabel x={frame.left} y={22} tone="strong">Referenz: Maximum, wenn die Keule nach Nord zeigt</SceneLabel>
  <SceneLabel x={frame.left} y={VARIABLE_Y - AMPLITUDE - 18} tone="strong"
    >Empfangen: Maximum beim Luftfahrzeug</SceneLabel
  >
</Plot>

<style>
  path {
    fill: none;
    stroke-width: 2;
  }

  .zero {
    stroke: var(--color-line);
  }

  .peak {
    stroke: var(--color-ink-muted);
  }

  .dot {
    stroke: var(--color-surface);
    stroke-width: 2;
    pointer-events: none;
  }
</style>
