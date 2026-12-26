<script lang="ts">
  /** Weg-Zeit-Bild einer Abfrage: hinauf auf 1030 MHz, Pause im Transponder, herunter auf 1090 MHz. */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Dimension, INITIAL_WIDTH, Plot, SERIES, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath, type Point } from './shapes';
  import type { SsrTiming } from './SsrModel';

  interface Props {
    rangeKm: number;
    timing: SsrTiming;
    /** Beschriftung der Trägerfrequenzen */
    uplink: string;
    downlink: string;
    /** Flanke, ab der die Zeit zählt */
    reference: string;
    /** Fortschritt des Signals auf dem ganzen Weg, 0 … 1 */
    progress: number;
  }

  let { rangeKm, timing, uplink, downlink, reference, progress }: Props = $props();

  /** Entfernungen in km, nach denen sich die Zeitachse richtet: Der Regler ändert das Bild, nicht nur die Achse. */
  const RANGE_STEPS_KM = [5, 7.5, 10, 15, 20, 30, 50, 75, 100, 150, 200, 300, 400];
  /** Mindestlänge der Maßlinie, damit sie als solche zu erkennen ist */
  const MIN_DELAY_PX = 14;
  /** Höhe der Beschriftung auf dem Weg, als Anteil der Entfernung */
  const LABEL_AT = 0.6;
  const LABEL_WIDTH = 58;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 250, left: 46, right: 18, top: 50, bottom: 50 }));
  const rangeEnd = $derived(
    RANGE_STEPS_KM.find((step) => step >= rangeKm) ?? RANGE_STEPS_KM[RANGE_STEPS_KM.length - 1]
  );
  const timeEnd = $derived(((timing.roundTripUs * rangeEnd) / rangeKm + timing.transponderDelayUs) * 1.08);
  const x = $derived(scaleLinear([0, timeEnd], [frame.left, frame.right]));
  const y = $derived(scaleLinear([0, rangeKm], [frame.bottom, frame.top]));
  const us = (value: number) => `${formatLocaleNumber(value, { maxFrac: 1 })} µs`;

  const arrival = $derived(timing.onewayUs);
  const departure = $derived(timing.onewayUs + timing.transponderDelayUs);
  const top = $derived(y(rangeKm));
  const signal = $derived.by((): Point => {
    const now = progress * timing.totalUs;
    if (now <= arrival) return [x(now), y((now / arrival) * rangeKm)];
    if (now <= departure) return [x(now), top];
    return [x(now), y(((timing.totalUs - now) / arrival) * rangeKm)];
  });
  const delayWidth = $derived(x(departure) - x(arrival));
  const middle = $derived((x(arrival) + x(departure)) / 2);
  /** Bei steiler Geraden fehlt links der Platz; dann steht der Name rechts daneben, unter der Pause. */
  const upInside = $derived(x(arrival * LABEL_AT) - 10 < frame.left + LABEL_WIDTH);
  const upLabel = $derived<Point>([
    x(arrival * LABEL_AT) + (upInside ? 14 : -10),
    y(rangeKm * LABEL_AT) + (upInside ? 42 : 0)
  ]);
  const downAt = $derived(x(departure + arrival * (1 - LABEL_AT)));
  const downInside = $derived(downAt + 10 + LABEL_WIDTH > frame.width);
  const downLabel = $derived<Point>([downAt + (downInside ? -14 : 10), y(rangeKm * LABEL_AT) + (downInside ? 42 : 0)]);
</script>

<Plot {frame} bind:width aria-hidden="true">
  <Axis scale={x} side="bottom" format={(v) => formatLocaleNumber(v)} title="Zeit ab {reference} (µs)" />
  <Axis scale={y} side="left" format={(v) => formatLocaleNumber(v)} title="km" />
  <line x1={frame.left} x2={frame.right} y1={top} y2={top} class="aircraft" />
  <path
    d={linePath([
      [x(0), y(0)],
      [x(arrival), top]
    ])}
    stroke={SERIES[0]}
  />
  <path
    d={linePath([
      [x(departure), top],
      [x(timing.totalUs), y(0)]
    ])}
    stroke={SERIES[1]}
  />
  <path
    d={linePath([
      [x(arrival), top],
      [x(departure), top]
    ])}
    stroke="var(--color-ink)"
    stroke-width="4"
  />
  {#if delayWidth >= MIN_DELAY_PX}
    <Dimension from={x(arrival)} to={x(departure)} at={top - 12} label={us(timing.transponderDelayUs)} />
  {:else}
    <SceneLabel x={middle} y={top - 10} anchor="middle" tone="strong">{us(timing.transponderDelayUs)} Pause</SceneLabel>
  {/if}
  <SceneLabel x={frame.right} y={top - (delayWidth > 60 ? 32 : 8)} anchor="end">Luftfahrzeug</SceneLabel>
  <SceneLabel x={upLabel[0]} y={upLabel[1] - 25} anchor={upInside ? 'start' : 'end'} tone="strong">{uplink}</SceneLabel>
  <SceneLabel x={upLabel[0]} y={upLabel[1] - 8} anchor={upInside ? 'start' : 'end'}>{us(arrival)}</SceneLabel>
  <SceneLabel anchor={downInside ? 'end' : 'start'} x={downLabel[0]} y={downLabel[1] - 25} tone="strong"
    >{downlink}</SceneLabel
  >
  <SceneLabel anchor={downInside ? 'end' : 'start'} x={downLabel[0]} y={downLabel[1] - 8}>{us(arrival)}</SceneLabel>
  <circle cx={signal[0]} cy={signal[1]} r="6" class="signal" />
</Plot>

<style>
  path {
    fill: none;
    stroke-width: 2;
  }

  .aircraft {
    stroke: var(--color-line-strong);
  }

  .signal {
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 2;
  }
</style>
