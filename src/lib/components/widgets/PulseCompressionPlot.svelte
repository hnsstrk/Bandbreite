<script lang="ts">
  /** Echos und Filterausgang zweier Ziele über gemeinsamer Entfernungsachse. */
  import { scaleLinear } from 'd3-scale';
  import { Axis, INITIAL_WIDTH, Plot, SERIES, Series, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber } from '$lib/utils/formatting';
  import { TARGET_SEPARATION_M, chirpSample, filterOutline } from './PulseCompressionModel';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath, type Point } from './shapes';

  interface Props {
    /** Länge des Echos c·τ/2 in m */
    rawResolutionM: number;
    /** Entfernung, die 1/B entspricht, in m */
    cellM: number;
    /** B·τ */
    timeBandwidth: number;
  }

  let { rawResolutionM, cellM, timeBandwidth }: Props = $props();

  const ECHO_TOP = 32;
  const ECHO_ROW = 44;
  const OUTPUT_TOP = 168;
  const CYCLES_START = 4;
  const CYCLES_END = 20;
  const CHIRP_STEPS = 400;
  /** Freier Rand der Achse als Anteil der Echolänge */
  const MARGIN = 0.04;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 380, left: 34, right: 14, top: OUTPUT_TOP, bottom: 50 }));
  /** Der Filterausgang dauert 2τ, also c·τ/2 nach beiden Seiten jedes Ziels. */
  const domain = $derived<[number, number]>([
    -rawResolutionM * (1 + MARGIN),
    TARGET_SEPARATION_M + rawResolutionM * (1 + MARGIN)
  ]);
  const x = $derived(scaleLinear(domain, [frame.left, frame.right]));
  const y = $derived(scaleLinear([0, 1.05], [frame.bottom, frame.top]));
  const targets = [
    { name: 'Ziel 1', at: 0, color: SERIES[0] },
    { name: 'Ziel 2', at: TARGET_SEPARATION_M, color: SERIES[1] }
  ];
  const chirp = (center: number, row: number) =>
    linePath(
      Array.from({ length: CHIRP_STEPS + 1 }, (_, i): Point => {
        const u = i / CHIRP_STEPS;
        return [
          x(center + (u - 0.5) * rawResolutionM),
          ECHO_TOP + (row + 0.5) * ECHO_ROW - chirpSample(u, CYCLES_START, CYCLES_END) * ECHO_ROW * 0.36
        ];
      })
    );
  const lines = $derived(
    targets.map((target) => ({
      id: target.name,
      color: target.color,
      points: filterOutline(
        target.at,
        cellM,
        timeBandwidth,
        domain,
        Math.max(200, Math.round(frame.right - frame.left))
      )
    }))
  );
  /** Zu dicht beieinander: Dann steht nur ein gemeinsamer Name an den Spitzen. */
  const apart = $derived(x(TARGET_SEPARATION_M) - x(0));
</script>

<Plot {frame} bind:width aria-hidden="true">
  <SceneLabel x={0} y={14} tone="title">Empfangen: ein langes Echo je Ziel</SceneLabel>
  {#each targets as target, row (target.name)}
    {@const left = x(target.at - rawResolutionM / 2)}
    <rect
      x={left}
      y={ECHO_TOP + row * ECHO_ROW + 3}
      width={x(target.at + rawResolutionM / 2) - left}
      height={ECHO_ROW - 6}
      fill={target.color}
      opacity="0.13"
    />
    <path d={chirp(target.at, row)} stroke={target.color} class="chirp" />
    <SceneLabel x={left - 6} y={ECHO_TOP + (row + 0.5) * ECHO_ROW + 4} anchor="end" tone="strong"
      >{target.name}</SceneLabel
    >
  {/each}
  <Axis
    scale={x}
    side="bottom"
    format={(v) => formatLocaleNumber(v / 1000, { maxFrac: 2 })}
    title="Entfernung gegen Ziel 1 (km)"
  />
  <Axis scale={y} side="left" values={[0, 0.5, 1]} format={(v) => formatLocaleNumber(v, { maxFrac: 1 })} />
  <Series {x} {y} {lines} />
  <SceneLabel x={0} y={OUTPUT_TOP - 22} tone="title">Nach dem angepassten Filter</SceneLabel>
  <SceneLabel x={x(0) - 8} y={y(0.9)} anchor="end" tone="strong">Ziel 1</SceneLabel>
  <SceneLabel x={x(0) + apart + 8} y={y(0.9)} tone="strong">Ziel 2</SceneLabel>
</Plot>

<style>
  .chirp {
    fill: none;
    stroke-width: 1.5;
  }
</style>
