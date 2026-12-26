<script lang="ts">
  /** Frequenzrampen und ihre Differenz über gemeinsamer Zeitachse in Rampendauern. */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Cursor, Dimension, INITIAL_WIDTH, Plot, SERIES, plotFrame } from '$lib/components/plot';
  import { formatFrequency, formatLocaleNumber, formatNumber } from '$lib/utils/formatting';
  import { instantaneousBeat, type FmcwResult } from './FmcwModel';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath } from './shapes';

  interface Props {
    result: FmcwResult;
    rampDurationS: number;
    ramps: number;
    /** Zeit seit Beginn der ersten Rampe in Rampendauern */
    time: number;
    onchange: (ramps: number) => void;
  }

  let { result, rampDurationS, ramps, time, onchange }: Props = $props();

  /** Kleinster gezeichneter Versatz in Rampendauern, damit er zu sehen ist */
  const MIN_VISUAL_DELAY = 0.14;
  const UPPER = 180;
  const LOWER = 84;
  const TOP = 44;
  const GAP = 56;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(
    plotFrame(width, { height: TOP + UPPER + GAP + LOWER + 50, left: 58, right: 12, top: TOP, bottom: 50 })
  );
  const x = $derived(scaleLinear([0, ramps], [frame.left, frame.right]));
  const frequency = scaleLinear([0, 1], [TOP + UPPER, TOP]);
  const difference = scaleLinear([0, 1], [TOP + UPPER + GAP + LOWER, TOP + UPPER + GAP]);
  const delay = $derived(Math.max(result.delayFraction, MIN_VISUAL_DELAY));

  const starts = $derived(Array.from({ length: ramps }, (_, i) => i));
  /** Das Echo der vorigen Rampe reicht in den Anfang der ersten hinein. */
  const echoes = $derived(
    [-1, ...starts].map((start) => {
      const from = Math.max(0, start + delay);
      const to = Math.min(ramps, start + 1 + delay);
      return linePath([
        [x(from), frequency(from - start - delay)],
        [x(to), frequency(to - start - delay)]
      ]);
    })
  );
  const phase = $derived(time % 1);
  const beat = $derived(instantaneousBeat(phase, delay, 1));
  const echoLevel = $derived((((phase - delay) % 1) + 1) % 1);
  const beatName = $derived(beat.usable ? `f_b = ${formatFrequency(result.beatHz, 2)}` : 'nicht auswertbar');
  const labelLeft = $derived(x(time) > frame.right - 130);
</script>

<Plot {frame} bind:width>
  {#each starts as start (start)}
    <rect x={x(start)} y={TOP} width={x(delay) - x(0)} height={UPPER + GAP + LOWER} class="unusable" />
  {/each}
  <Axis
    scale={x}
    side="bottom"
    values={[0, 0.5, 1, 1.5, 2]}
    format={(v) => formatLocaleNumber(v * rampDurationS * 1e6, { maxFrac: 1 })}
    title="Zeit (µs)"
    grid={false}
  />
  <Axis scale={frequency} side="left" values={[0, 1]} format={(v) => (v === 0 ? 'f₀' : 'f₀ + B')} />
  <Axis scale={difference} side="left" values={[0]} format={() => '0'} />

  {#each starts as start (start)}
    <path
      d={linePath([
        [x(start), frequency(0)],
        [x(start + 1), frequency(1)]
      ])}
      stroke={SERIES[0]}
    />
    <path
      d={linePath([
        [x(start), difference(1 - delay)],
        [x(start + delay), difference(1 - delay)]
      ])}
      stroke={SERIES[2]}
      stroke-dasharray="4 4"
    />
    <path
      d={linePath([
        [x(start + delay), difference(delay)],
        [x(start + 1), difference(delay)]
      ])}
      stroke={SERIES[2]}
    />
  {/each}
  {#each echoes as d, i (i)}
    <path {d} stroke={SERIES[1]} />
  {/each}
  <Dimension from={x(0.75)} to={x(0.75 + delay)} at={frequency(0.75)} label="" />

  <line x1={x(time)} x2={x(time)} y1={frequency(phase)} y2={frequency(echoLevel)} stroke={SERIES[2]} stroke-width="4" />
  <SceneLabel
    x={x(time) + (labelLeft ? -9 : 9)}
    y={difference(beat.hz) - 9}
    anchor={labelLeft ? 'end' : 'start'}
    tone="strong"
    text={beatName}
  />
  <Cursor
    scale={x}
    value={time}
    {onchange}
    label="Zeitpunkt"
    format={(v) => `${formatNumber(v * rampDurationS * 1e6, 1)} µs`}
    snap={(v) => Math.round(v * 100) / 100}
  />
  <circle cx={x(time)} cy={difference(beat.hz)} r="5" fill={SERIES[2]} class="dot" />
  <!-- Texte zuletzt: Ihr Rand unterbricht Zeiger und Gitter. -->
  <SceneLabel x={0} y={14} tone="title">Frequenz über der Zeit</SceneLabel>
  <SceneLabel x={0} y={TOP + UPPER + 34} tone="title">Differenz von Sendesignal und Echo</SceneLabel>
  <SceneLabel x={x(0.8) - 8} y={frequency(0.8) - 8} anchor="end" tone="strong">gesendet</SceneLabel>
  <SceneLabel x={x(0.55 + delay) + 8} y={frequency(0.55) + 14} tone="strong">Echo</SceneLabel>
  <SceneLabel
    x={x(0.75 + delay) + 8}
    y={frequency(0.75) + 4}
    text={frame.compact ? 't_R' : `t_R = ${formatNumber(result.delayS * 1e9, 0)} ns`}
  />
  <SceneLabel x={frame.left - 8} y={difference(1 - delay) + 4} anchor="end" tone="quiet" text="B − f_b" />
</Plot>

<style>
  path {
    fill: none;
    stroke-width: 2;
  }

  .unusable {
    fill: var(--color-rest);
    opacity: 0.18;
  }

  .dot {
    stroke: var(--color-surface);
    stroke-width: 2;
    pointer-events: none;
  }
</style>
