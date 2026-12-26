<script lang="ts">
  /** Weg-Zeit-Diagramm über mehrere Pulsperioden. */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Cursor, Dimension, MARKER, Plot, SERIES, measureText, plotFrame } from '$lib/components/plot';
  import { formatDistance, formatLocaleNumber, formatNumber } from '$lib/utils/formatting';
  import { LABEL_ASCENT, LABEL_DESCENT, placePulseLabels, type PulseLabel } from './RadarPulseLabels';
  import { pulsePositionAt, shownPeriods, type RadarPulseResult } from './RadarPulseModel';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath } from './shapes';

  interface Props {
    width: number;
    rangeM: number;
    result: RadarPulseResult;
    /** Länge der Zeitachse in s */
    spanS: number;
    /** Gezeigter Zeitpunkt in s */
    tS: number;
    onchange: (seconds: number) => void;
  }

  let { width, rangeM, result, spanS, tS, onchange }: Props = $props();

  /** Ab dieser Achsenlänge zählt die Zeit in ms statt µs. */
  const MILLISECONDS_FROM_S = 5e-3;
  const HEADROOM = 1.16;

  const frame = $derived(plotFrame(width, { height: 400, left: 48, right: 14, top: 66, bottom: 52 }));
  const x = $derived(scaleLinear([0, spanS], [frame.left, frame.right]));
  const topM = $derived(Math.max(rangeM, result.unambiguousRangeM) * HEADROOM);
  const y = $derived(scaleLinear([0, topM], [frame.bottom, frame.top]));

  const inMs = $derived(spanS > MILLISECONDS_FROM_S);
  const time = (seconds: number, digits = 1) =>
    inMs ? `${formatNumber(seconds * 1e3, digits + 1)} ms` : `${formatNumber(seconds * 1e6, digits)} µs`;
  const oneWayS = $derived(result.roundTripS / 2);
  const starts = $derived(Array.from({ length: shownPeriods(result.skippedPeriods) }, (_, i) => i * result.priS));
  const positions = $derived(
    starts
      .map((start) => ({ start, ...pulsePositionAt(tS - start, rangeM) }))
      .filter((position) => position.phase !== 'pause')
  );
  /** Der Sendeimpuls, dem das Radar das Echo zuschreibt */
  const wrongStart = $derived(result.skippedPeriods * result.priS);
  const apexX = $derived(x(wrongStart + result.apparentDelayS / 2));
  /** Liegen Ziel und Grenze eng beieinander, weicht die Beschriftung nach unten aus. */
  const close = $derived(Math.abs(y(rangeM) - y(result.unambiguousRangeM)) < 20);

  const limitText = $derived(`eindeutig bis ${formatDistance(result.unambiguousRangeM, 0)}`);
  const apparentText = $derived(`scheinbar ${formatDistance(result.apparentRangeM, 1)}`);
  const labels = $derived(
    placePulseLabels({
      left: frame.left,
      right: frame.right,
      bottom: frame.bottom,
      cursorX: x(tS),
      limitY: y(result.unambiguousRangeM),
      limitBelow: close && rangeM > result.unambiguousRangeM,
      limitWidth: measureText(limitText, 12, 600),
      apex: result.ambiguous
        ? {
            from: x(wrongStart),
            to: x(result.roundTripS),
            x: apexX,
            y: y(result.apparentRangeM),
            width: measureText(apparentText, 12, 600)
          }
        : undefined
    })
  );
  const targetText = $derived(`Ziel ${formatDistance(rangeM, 1)}`);
  /** „Ziel“ steht rechts und weicht der Zeitmarke nach links aus. */
  const targetWidth = $derived(measureText(targetText, 12, 600));
  const targetLeft = $derived(x(tS) > frame.right - targetWidth - 14);
</script>

{#snippet plate(label: PulseLabel, text: string)}
  <rect
    x={label.x - 3}
    y={label.y - LABEL_ASCENT}
    width={label.width + 6}
    height={LABEL_ASCENT + LABEL_DESCENT}
    class="plate"
  />
  <SceneLabel x={label.x} y={label.y} tone="strong" {text} />
{/snippet}

<Plot {frame}>
  <SceneLabel x={0} y={13} tone="title">Weg des Impulses über der Zeit</SceneLabel>
  <Axis
    scale={x}
    side="bottom"
    format={(v) => formatLocaleNumber(v * (inMs ? 1e3 : 1e6), { maxFrac: 1 })}
    title={inMs ? 'Zeit (ms)' : 'Zeit (µs)'}
    grid={false}
  />
  <Axis
    scale={y}
    side="left"
    format={(v) => formatLocaleNumber(v / 1000, { maxFrac: 1 })}
    title={frame.compact ? 'km' : 'Entfernung (km)'}
  />
  <line
    x1={frame.left}
    y1={y(result.unambiguousRangeM)}
    x2={frame.right}
    y2={y(result.unambiguousRangeM)}
    class="limit"
  />
  <line x1={frame.left} y1={y(rangeM)} x2={frame.right} y2={y(rangeM)} class="target" />

  {#each starts as start, i (i)}
    <g opacity={i === 0 ? 1 : 0.35} clip-path="inset(0)" stroke-width={i === 0 ? 2.5 : 2}>
      <path
        d={linePath([
          [x(start), y(0)],
          [Math.min(x(start + oneWayS), frame.right), y(Math.min(rangeM, ((spanS - start) / oneWayS) * rangeM))]
        ])}
        stroke={SERIES[0]}
      />
      {#if start + oneWayS < spanS}
        {@const endS = Math.min(start + result.roundTripS, spanS)}
        <path
          d={linePath([
            [x(start + oneWayS), y(rangeM)],
            [x(endS), y((1 - (endS - start - oneWayS) / oneWayS) * rangeM)]
          ])}
          stroke={SERIES[1]}
        />
      {/if}
    </g>
  {/each}

  {#if result.ambiguous}
    <path
      d={linePath([
        [x(wrongStart), y(0)],
        [apexX, y(result.apparentRangeM)],
        [x(result.roundTripS), y(0)]
      ])}
      class="wrong"
    />
  {/if}

  <SceneLabel
    x={targetLeft ? x(tS) - 10 : frame.right - 4}
    y={y(rangeM) + (close && rangeM < result.unambiguousRangeM ? 16 : -6)}
    anchor="end"
    tone="strong"
    text={targetText}
  />
  <Dimension from={x(0)} to={x(result.priS)} at={frame.top - 28} label={`PRI ${time(result.priS)}`} />
  <Cursor
    scale={x}
    value={tS}
    {onchange}
    label="Zeitpunkt"
    format={(v) => time(v, 0)}
    snap={(v) => (Math.round((v / spanS) * 300) / 300) * spanS}
  />
  {#each positions as { start, fraction } (start)}
    <circle cx={x(tS)} cy={y(fraction * rangeM)} r="5" fill={MARKER} class="front" />
  {/each}
  {@render plate(labels.limit, limitText)}
  {#if labels.apparent}{@render plate(labels.apparent, apparentText)}{/if}
</Plot>

<style>
  path {
    fill: none;
    stroke-linejoin: round;
  }

  .target {
    stroke: var(--color-ink-muted);
  }

  .limit {
    stroke: var(--color-ink);
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }

  .plate {
    fill: var(--color-surface);
    pointer-events: none;
  }

  .wrong {
    stroke: var(--color-ink);
    stroke-width: 2;
    stroke-dasharray: 5 4;
  }

  .front {
    stroke: var(--color-surface);
    stroke-width: 2;
    pointer-events: none;
  }
</style>
