<script lang="ts">
  /**
   * Blick auf die Empfangsantenne: Das E-Feld der Welle steht senkrecht, das Lot
   * fällt von seiner Spitze auf die verdrehte Antenne. Nur das Stück auf der
   * Antenne erzeugt Spannung. Darunter Feld- und Leistungsanteil als Balken.
   */
  import { Plot, SERIES, plotFrame } from '$lib/components/plot';
  import { formatNumber } from '$lib/utils/formatting';
  import Arrow from './Arrow.svelte';
  import SceneLabel from './SceneLabel.svelte';
  import { arcPath, linePath, type Point } from './shapes';

  interface Props {
    width: number;
    angleDeg: number;
    /** Zirkulare Empfangsantenne: Der Winkel spielt keine Rolle. */
    circular: boolean;
    /** Anteil des Feldes, den die Antenne aufnimmt, 0 … 1 */
    fieldShare: number;
  }

  let { width, angleDeg, circular, fieldShare }: Props = $props();

  const R = 104;
  const BARS_TOP = 272;
  const HEIGHT = 326;
  const E_COLOR = SERIES[1];

  const frame = $derived(plotFrame(width, { height: HEIGHT, left: 0, right: 0, top: 0, bottom: 0 }));
  const center = $derived<Point>([width / 2 - 20, 136]);
  /** Punkt in Richtung der Antenne, `r` in px von der Mitte */
  const along = (r: number): Point => {
    const angle = (angleDeg * Math.PI) / 180;
    return [center[0] + r * Math.sin(angle), center[1] - r * Math.cos(angle)];
  };
  const tip = $derived<Point>([center[0], center[1] - R]);
  const foot = $derived(along(R * fieldShare));
  const end = $derived(along(R + 14));
  /** Der Winkelbogen braucht Platz für seine Zahl. */
  const arcRadius = 44;
  const arcLabel = $derived.by((): Point => {
    const angle = ((angleDeg / 2) * Math.PI) / 180;
    const r = arcRadius + 16;
    return [center[0] + r * Math.sin(angle), center[1] - r * Math.cos(angle) + 4];
  });
  const bars = $derived([
    { name: 'Feld', formula: circular ? '1/√2' : 'cos α', share: fieldShare, color: E_COLOR },
    { name: 'Leistung', formula: circular ? '1/2' : 'cos²α', share: fieldShare ** 2, color: SERIES[0] }
  ]);
  const barLeft = 118;
  const barWidth = $derived(width - barLeft - 58);
</script>

<Plot {frame} aria-hidden="true">
  <SceneLabel x={0} y={14} tone="title">Blick auf die Empfangsantenne</SceneLabel>
  {#if circular}
    <circle cx={center[0]} cy={center[1]} r={R * Math.SQRT1_2} class="ring" />
    <Arrow from={center} to={tip} color={E_COLOR} width={3} head={12} />
    <SceneLabel x={center[0] - 10} y={tip[1] + 14} anchor="end" tone="strong">E der Welle</SceneLabel>
    <SceneLabel x={center[0] + R * Math.SQRT1_2 + 10} y={center[1] - 4}>zirkulare</SceneLabel>
    <SceneLabel x={center[0] + R * Math.SQRT1_2 + 10} y={center[1] + 12}>Antenne</SceneLabel>
    <SceneLabel x={center[0]} y={center[1] + R + 14} anchor="middle" tone="quiet"
      >Der Winkel spielt keine Rolle.</SceneLabel
    >
  {:else}
    <path d={linePath([along(-(R + 14)), end])} class="antenna" />
    <Arrow from={center} to={tip} color={E_COLOR} width={3} head={12} />
    {#if angleDeg > 0}
      <path d={linePath([tip, foot])} class="plumb" />
      <path d={arcPath(center, arcRadius, 90, 90 - angleDeg)} class="angle" />
    {/if}
    <path d={linePath([center, foot])} stroke={E_COLOR} stroke-width="7" />
    <SceneLabel x={center[0] - 10} y={tip[1] + 14} anchor="end" tone="strong">E der Welle</SceneLabel>
    <SceneLabel x={Math.min(end[0] + 6, width - 112)} y={end[1] + (angleDeg > 70 ? -12 : 4)} tone="strong"
      >Empfangsantenne</SceneLabel
    >
    {#if angleDeg >= 15}
      <SceneLabel x={arcLabel[0]} y={arcLabel[1]} anchor="middle">α</SceneLabel>
    {/if}
    {#if fieldShare > 0.25}
      {@const middle = along(R * fieldShare * 0.62)}
      <SceneLabel x={middle[0] + 12} y={middle[1] + 16}>wirksam: {formatNumber(fieldShare, 2)} · E</SceneLabel>
    {:else}
      <SceneLabel x={center[0] + 12} y={center[1] + 34}>kaum Feld längs der Antenne</SceneLabel>
    {/if}
  {/if}

  {#each bars as { name, formula, share, color }, i (name)}
    {@const y = BARS_TOP + i * 26}
    <SceneLabel x={0} y={y + 4} tone="strong">{name}</SceneLabel>
    <SceneLabel x={62} y={y + 4} tone="quiet">{formula}</SceneLabel>
    <rect x={barLeft} y={y - 4} width={barWidth} height="8" class="track" />
    <rect x={barLeft} y={y - 4} width={barWidth * share} height="8" fill={color} />
    <SceneLabel x={width} y={y + 4} anchor="end" tone="strong">{formatNumber(share * 100, 1)} %</SceneLabel>
  {/each}
</Plot>

<style>
  .antenna {
    fill: none;
    stroke: var(--color-rest);
    stroke-width: 3;
  }

  .plumb {
    fill: none;
    stroke: var(--color-ink);
    stroke-dasharray: 4 3;
  }

  .angle {
    fill: none;
    stroke: var(--color-marker);
    stroke-width: 2;
  }

  .ring {
    fill: none;
    stroke: var(--color-rest);
    stroke-width: 3;
  }

  .track {
    fill: var(--color-band);
  }
</style>
