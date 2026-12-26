<script lang="ts">
  /** Zwei Reihen über derselben Geschwindigkeitsachse: eine PRF, zwei gestaffelte PRFs. */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Cursor, INITIAL_WIDTH, Plot, REST, SERIES, Series, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber, formatNumber } from '$lib/utils/formatting';
  import { blindHalfWidthMs, filterResponse, msToKmh, staggeredResponse } from './BlindSpeedModel';
  import SceneLabel from './SceneLabel.svelte';

  interface Props {
    prf1Hz: number;
    prf2Hz: number;
    /** Erste Blindgeschwindigkeit je PRF in m/s */
    blind1Ms: number;
    blind2Ms: number;
    /** Erste gemeinsame Blindgeschwindigkeit in m/s, 0 = keine */
    commonMs: number;
    /** Ende der Achse in m/s */
    endMs: number;
    targetMs: number;
    onchange: (velocityMs: number) => void;
  }

  let { prf1Hz, prf2Hz, blind1Ms, blind2Ms, commonMs, endMs, targetMs, onchange }: Props = $props();

  const ROW = 118;
  const TOP = 68;
  const GAP = 56;
  const STEPS = 720;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(
    plotFrame(width, { height: TOP + 2 * ROW + GAP + 86, left: 46, right: 18, top: TOP, bottom: 86 })
  );
  const x = $derived(scaleLinear([0, endMs], [frame.left, frame.right]));
  const upper = scaleLinear([0, 1], [TOP + ROW, TOP]);
  const lower = scaleLinear([0, 1], [TOP + 2 * ROW + GAP, TOP + ROW + GAP]);
  /** Dieselbe Achse als Doppler-Frequenz in Vielfachen der PRF und in km/h */
  const orders = $derived(scaleLinear([0, endMs / blind1Ms], [frame.left, frame.right]));
  const kmh = $derived(scaleLinear([0, msToKmh(endMs)], [frame.left, frame.right]));

  const points = (value: (velocity: number) => number) =>
    Array.from({ length: STEPS + 1 }, (_, i) => {
      const velocity = (i / STEPS) * endMs;
      return { x: velocity, y: value(velocity) };
    });
  const single = $derived([{ id: 'eine', color: SERIES[0], points: points((v) => filterResponse(v, blind1Ms)) }]);
  const both = $derived([
    { id: 'prf1', color: REST, dashed: true, points: points((v) => filterResponse(v, blind1Ms) * Math.SQRT1_2) },
    { id: 'prf2', color: REST, dashed: true, points: points((v) => filterResponse(v, blind2Ms) * Math.SQRT1_2) },
    { id: 'beide', color: SERIES[1], points: points((v) => staggeredResponse(v, blind1Ms, blind2Ms)) }
  ]);
  /** Unterdrückte Bereiche einer Lückenreihe im Abstand `spacing` */
  const gaps = (spacing: number, halfWidth: number) => {
    if (!(spacing > 0)) return [];
    return Array.from({ length: Math.floor((endMs + halfWidth) / spacing) + 1 }, (_, n) => ({
      from: x(Math.max(0, n * spacing - halfWidth)),
      to: x(Math.min(endMs, n * spacing + halfWidth))
    }));
  };
  const singleGaps = $derived(gaps(blind1Ms, blindHalfWidthMs(blind1Ms)));
  /** Um die gemeinsame Lücke bestimmt die langsamere der beiden Flanken die Breite. */
  const commonGaps = $derived(gaps(commonMs, blindHalfWidthMs(Math.max(blind1Ms, blind2Ms))));
  const commonShown = $derived(commonMs > 0 && commonMs <= endMs);
  const hertz = (value: number) => `${formatLocaleNumber(value)} Hz`;
</script>

<Plot {frame} bind:width>
  {#each singleGaps as gap, i (i)}
    <rect x={gap.from} y={TOP} width={gap.to - gap.from} height={ROW} class="gap" />
  {/each}
  {#each commonGaps as gap, i (i)}
    <rect x={gap.from} y={TOP + ROW + GAP} width={gap.to - gap.from} height={ROW} class="gap" />
  {/each}

  <Axis
    scale={orders}
    side="top"
    format={(v) => formatLocaleNumber(v, { maxFrac: 1 })}
    title={frame.compact ? 'Doppler / PRF' : 'Doppler-Frequenz in Vielfachen der PRF'}
  />
  <Axis scale={x} side="bottom" format={(v) => formatLocaleNumber(v, { maxFrac: 1 })} title="m/s" grid={false} />
  <Axis
    scale={kmh}
    side="bottom"
    format={(v) => formatLocaleNumber(v)}
    title="km/h"
    grid={false}
    at={frame.bottom + 44}
  />
  {#each [upper, lower] as scale, i (i)}
    <Axis {scale} side="left" values={[0, 0.5, 1]} format={(v) => formatLocaleNumber(v, { maxFrac: 1 })} />
  {/each}
  <line x1={frame.left} x2={frame.right} y1={TOP + ROW} y2={TOP + ROW} class="base" />

  <Series {x} y={upper} lines={single} />
  <Series {x} y={lower} lines={both} />
  <Cursor
    scale={x}
    value={targetMs}
    {onchange}
    label="Radialgeschwindigkeit des Ziels"
    format={(v) => `${formatNumber(v, 0)} m/s`}
  />
  <circle cx={x(targetMs)} cy={upper(filterResponse(targetMs, blind1Ms))} r="5" fill={SERIES[0]} class="dot" />
  <circle
    cx={x(targetMs)}
    cy={lower(staggeredResponse(targetMs, blind1Ms, blind2Ms))}
    r="5"
    fill={SERIES[1]}
    class="dot"
  />
  <!-- Texte zuletzt: Ihr Rand unterbricht Zeiger und Gitter. -->
  <SceneLabel x={0} y={14} tone="title" text={`Eine PRF: ${hertz(prf1Hz)}`} />
  <SceneLabel
    x={0}
    y={TOP + ROW + 40}
    tone="title"
    text={frame.compact ? `Zwei PRF: + ${hertz(prf2Hz)}` : `Gestaffelt: ${hertz(prf1Hz)} und ${hertz(prf2Hz)}`}
  />
  <SceneLabel x={x(2 * blind1Ms)} y={TOP + ROW + 16} anchor="middle" tone="strong">blind</SceneLabel>
  {#if commonShown}
    <SceneLabel x={frame.right} y={TOP + ROW + 40} anchor="end" tone="strong">
      gemeinsame Lücke {formatNumber(commonMs, 0)} m/s
    </SceneLabel>
  {/if}
</Plot>

<style>
  .gap {
    fill: var(--color-rest);
    opacity: 0.22;
  }

  .base {
    stroke: var(--color-line-strong);
  }

  .dot {
    stroke: var(--color-surface);
    stroke-width: 2;
    pointer-events: none;
  }
</style>
