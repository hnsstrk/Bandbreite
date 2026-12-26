<script lang="ts">
  /** Phase des Echos als Zeiger: eine Umdrehung je halber Wellenlänge Zielweg. */
  import { MARKER, Plot, SERIES, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber, formatNumber, formatWavelength } from '$lib/utils/formatting';
  import Arrow from './Arrow.svelte';
  import { echoPhaseTurns } from './DopplerModel';
  import SceneLabel from './SceneLabel.svelte';
  import { arcPath, type Point } from './shapes';

  interface Props {
    width: number;
    velocityMs: number;
    wavelengthM: number;
    dopplerHz: number;
    /** Zielweg in Vielfachen von λ/2, 0 … 1 */
    cycles: number;
  }

  let { width, velocityMs, wavelengthM, dopplerHz, cycles }: Props = $props();

  const HEIGHT = 330;
  const RADIUS = 66;
  const DIAL_Y = 108;
  const TRACK_Y = 232;
  const TRACK = 190;

  const frame = $derived(plotFrame(width, { height: HEIGHT, left: 0, right: 0, top: 0, bottom: 0 }));
  const center = $derived<Point>([width / 2, DIAL_Y]);
  const direction = $derived(Math.sign(velocityMs));
  const travelM = $derived(direction * cycles * (wavelengthM / 2));
  const phaseDeg = $derived(echoPhaseTurns(travelM, wavelengthM) * 360);
  const tip = $derived<Point>([
    center[0] + RADIUS * Math.cos((phaseDeg * Math.PI) / 180),
    center[1] - RADIUS * Math.sin((phaseDeg * Math.PI) / 180)
  ]);
  /** Annähern heißt nach links, zum Radar hin. */
  const trackFrom = $derived(width / 2 + (direction >= 0 ? TRACK / 2 : -TRACK / 2));
  const trackX = $derived(trackFrom - direction * cycles * TRACK);
</script>

<Plot {frame} aria-hidden="true">
  <SceneLabel x={width / 2} y={14} anchor="middle" tone="title">Phase des Echos</SceneLabel>
  <circle cx={center[0]} cy={center[1]} r={RADIUS} class="dial" />
  <line x1={center[0]} y1={center[1]} x2={center[0] + RADIUS} y2={center[1]} class="zero" />
  {#if Math.abs(phaseDeg) > 4}
    <path d={arcPath(center, 26, 0, phaseDeg)} class="arc" />
  {/if}
  <Arrow from={center} to={tip} color={SERIES[1]} width={3} head={12} />
  <SceneLabel x={center[0] + RADIUS + 10} y={center[1] + 4} tone="strong">{formatNumber(phaseDeg, 0)}°</SceneLabel>

  <line x1={width / 2 - TRACK / 2} x2={width / 2 + TRACK / 2} y1={TRACK_Y} y2={TRACK_Y} class="track" />
  {#each [-1, 1] as side (side)}
    <line
      x1={width / 2 + (side * TRACK) / 2}
      x2={width / 2 + (side * TRACK) / 2}
      y1={TRACK_Y - 6}
      y2={TRACK_Y + 6}
      class="track"
    />
  {/each}
  <circle cx={trackX} cy={TRACK_Y} r="6" fill={MARKER} />
  <SceneLabel x={width / 2} y={TRACK_Y - 14} anchor="middle">
    Zielweg λ/2 = {formatWavelength(wavelengthM / 2)}
  </SceneLabel>
  <SceneLabel x={width / 2} y={TRACK_Y + 30} anchor="middle" tone="strong">je λ/2 eine Umdrehung</SceneLabel>
  <SceneLabel x={width / 2} y={TRACK_Y + 50} anchor="middle">
    {direction === 0
      ? 'Ziel ruht: Die Phase steht'
      : `${formatLocaleNumber(Math.abs(dopplerHz))} Umdrehungen je Sekunde`}
  </SceneLabel>
</Plot>

<style>
  .dial {
    fill: none;
    stroke: var(--color-line-strong);
  }

  .zero {
    stroke: var(--color-line-strong);
    stroke-dasharray: 4 4;
  }

  .arc {
    fill: none;
    stroke: var(--color-ink);
  }

  .track {
    stroke: var(--color-ink-muted);
  }
</style>
