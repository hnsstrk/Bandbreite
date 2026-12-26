<script lang="ts">
  /**
   * Draufsicht des Gleichwellennetzes: zwei Sender, ein verschiebbarer Empfänger
   * und die Gebiete, in denen der Wegunterschied das Schutzintervall übersteigt.
   */
  import { scaleLinear } from 'd3-scale';
  import { Dimension, INITIAL_WIDTH, Plot, SERIES, plotFrame, shortLength, measureText } from '$lib/components/plot';
  import { clamp } from '$lib/utils/handlers';
  import { DAB_SFN_LIMITS, guardBoundary, guardDistanceM, type DabSfnResult } from './DabSfnModel';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath, type Point } from './shapes';

  interface Props {
    spacingM: number;
    guardS: number;
    positionPercent: number;
    offsetPercent: number;
    result: DabSfnResult;
  }

  let { spacingM, guardS, positionPercent = $bindable(), offsetPercent = $bindable(), result }: Props = $props();

  const HEIGHT = 340;
  /** Kartenbreite: 1,5 Senderabstände, mindestens etwas mehr als c·Δ */
  const SPAN_FACTOR = 1.5;
  const GUARD_FACTOR = 1.2;
  /** Platz für den Empfänger und seinen Namen am oberen und unteren Kartenrand in px */
  const RECEIVER_ROOM = 48;

  let width = $state(INITIAL_WIDTH);
  let dragging = $state(false);

  const frame = $derived(plotFrame(width, { height: HEIGHT, left: 0, right: 0, top: 24, bottom: 64 }));
  const guardM = $derived(guardDistanceM(guardS));
  /** Auf breiter Karte wird der Maßstab kleiner, damit die größte Ablage quer noch darauf passt. */
  const acrossM = $derived((DAB_SFN_LIMITS.offsetPercent.max / 100) * spacingM);
  const spanM = $derived(
    Math.max(
      SPAN_FACTOR * spacingM,
      GUARD_FACTOR * guardM,
      (acrossM * (frame.right - frame.left)) / ((frame.bottom - frame.top) / 2 - RECEIVER_ROOM)
    )
  );
  const x = $derived(scaleLinear([(spacingM - spanM) / 2, (spacingM + spanM) / 2], [frame.left, frame.right]));
  /** Gleicher Maßstab in beiden Richtungen */
  const pxPerM = $derived((frame.right - frame.left) / spanM);
  const middle = $derived((frame.top + frame.bottom) / 2);
  const y = $derived((offsetM: number) => middle - offsetM * pxPerM);

  const zones = $derived.by(() => {
    const boundary = guardBoundary(spacingM, guardS, 2 * spanM);
    if (boundary.length === 0) return [];
    return [
      { id: 1, path: linePath(boundary.map((p): Point => [x(p.x), y(p.y)])) },
      { id: 2, path: linePath(boundary.map((p): Point => [x(spacingM - p.x), y(p.y)])) }
    ];
  });
  const receiver = $derived({
    x: x((positionPercent / 100) * spacingM),
    y: y((offsetPercent / 100) * spacingM)
  });
  const stations = $derived([
    { id: 1, x: x(0), color: SERIES[0], distanceM: result.distance1M },
    { id: 2, x: x(spacingM), color: SERIES[1], distanceM: result.distance2M }
  ]);
  /** Steht der Empfänger über der Strecke, rücken die Namen der Sender darunter. */
  const above = $derived(offsetPercent > 0);
  const scales = $derived([
    { id: 'spacing', lengthM: spacingM, y: frame.bottom + 24, text: `Senderabstand ${shortLength(spacingM)}` },
    { id: 'guard', lengthM: guardM, y: frame.bottom + 52, text: `Schutzintervall als Weg ${shortLength(guardM)}` }
  ]);
  /** Die Entfernungen stehen nur an Linien, die lang genug sind. */
  const MIN_LINE_PX = 90;
  const uid = $props.id();

  function handlePointer(event: PointerEvent & { currentTarget: SVGRectElement }) {
    if (event.type === 'pointerdown') {
      dragging = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (!dragging) return;
    const box = event.currentTarget.getBoundingClientRect();
    const percent = 100 / spacingM;
    const { positionPercent: along, offsetPercent: across } = DAB_SFN_LIMITS;
    positionPercent = Math.round(clamp(x.invert(event.clientX - box.left) * percent, along.min, along.max));
    offsetPercent = Math.round(
      clamp(((middle - frame.top - (event.clientY - box.top)) / pxPerM) * percent, across.min, across.max)
    );
  }

  /** Halbe Breite der Beschriftung am Empfänger; hält sie am Rand im Bild. */
  const nameHalf = $derived(measureText('Empfänger', 12, 600) / 2 + 2);
</script>

<Plot {frame} bind:width>
  <defs>
    <clipPath id="{uid}-map">
      <rect x="0" y={frame.top} width={frame.right} height={frame.bottom - frame.top} />
    </clipPath>
  </defs>
  <text x="0" y="14" class="title">
    {zones.length > 0 ? 'In den grauen Gebieten stört der entfernte Sender' : 'Überall im Schutzintervall'}
  </text>
  <g clip-path="url(#{uid}-map)">
    <rect x="0" y={frame.top} width={frame.right} height={frame.bottom - frame.top} class="ground" />
    {#each zones as zone (zone.id)}<path d={zone.path} class="zone" />{/each}
    <line x1={stations[0].x} x2={stations[1].x} y1={middle} y2={middle} class="axis" />
    {#each stations as station (station.id)}
      <line x1={station.x} y1={middle} x2={receiver.x} y2={receiver.y} stroke={station.color} class="path" />
    {/each}
  </g>
  {#each stations as station (station.id)}
    <circle cx={station.x} cy={middle} r="7" fill={station.color} />
    <SceneLabel
      x={station.x}
      y={above ? middle + 24 : middle - 14}
      anchor="middle"
      tone="title"
      text="Sender {station.id}"
    />
    {#if Math.abs(station.x - receiver.x) > MIN_LINE_PX}
      <SceneLabel
        x={(station.x + receiver.x) / 2}
        y={(middle + receiver.y) / 2 + (above ? -10 : 18)}
        anchor="middle"
        text={shortLength(station.distanceM)}
      />
    {/if}
  {/each}
  <circle cx={receiver.x} cy={receiver.y} r="8" class="receiver" />
  <SceneLabel
    x={Math.max(nameHalf, Math.min(frame.right - nameHalf, receiver.x))}
    y={above ? receiver.y - 15 : receiver.y + 38}
    anchor="middle"
    tone="strong"
    text="Empfänger"
  />
  {#each scales as bar (bar.id)}
    <Dimension from={x((spacingM - bar.lengthM) / 2)} to={x((spacingM + bar.lengthM) / 2)} at={bar.y} label="" />
    <SceneLabel x={x(spacingM / 2)} y={bar.y - 8} anchor="middle" text={bar.text} />
  {/each}
  <rect
    x="0"
    y={frame.top}
    width={frame.right}
    height={frame.bottom - frame.top}
    class="grab"
    class:dragging
    role="presentation"
    onpointerdown={handlePointer}
    onpointermove={handlePointer}
    onpointerup={() => (dragging = false)}
    onpointercancel={() => (dragging = false)}
  />
</Plot>

<style>
  .title {
    font-weight: 500;
    fill: var(--color-ink);
  }

  .ground {
    fill: none;
    stroke: var(--color-line);
  }

  .zone {
    fill: var(--color-band);
    stroke: var(--color-ink);
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }

  .axis {
    stroke: var(--color-rest);
  }

  .path {
    stroke-width: 2;
  }

  .receiver {
    fill: var(--color-marker);
    stroke: var(--color-surface);
    stroke-width: 2;
  }

  .grab {
    fill: transparent;
    cursor: grab;
    touch-action: pan-y;
  }

  .dragging {
    cursor: grabbing;
  }
</style>
