<script lang="ts">
  /**
   * Polardiagramm einer Richtcharakteristik in einer Schnittebene.
   *
   * Erwartet fertige Abtastwerte aus `antennaMath.ts`. 0° zeigt nach rechts,
   * die Winkel laufen gegen den Uhrzeigersinn. Der −3-dB-Ring trägt die
   * Halbwertsbreite; die Ringwerte stehen auf einem freien Strahl.
   */
  import { Plot, SERIES, plotFrame } from '$lib/components/plot';
  import { fieldToDb, type PatternSample } from '$lib/utils/antennaMath';
  import { formatLocaleNumber } from '$lib/utils/formatting';
  import type { SourceSymbol } from './AntennaPatternOptions';
  import SceneLabel from './SceneLabel.svelte';
  import { arcPath, linePath, type Point } from './shapes';

  interface Props {
    /** Verfügbare Breite in px */
    width: number;
    title: string;
    samples: readonly PatternSample[];
    source: SourceSymbol;
    scale?: 'db' | 'linear';
    /** Pegel in der Mitte der dB-Skala */
    floorDb?: number;
    mainLobeDeg?: number;
    /** Halbwertsbreite in Grad; fehlt sie, strahlt die Antenne rundum */
    beamwidthDeg?: number;
  }

  let { width, title, samples, source, scale = 'db', floorDb = -40, mainLobeDeg = 0, beamwidthDeg }: Props = $props();

  const MAX_SIZE = 400;
  const HEAD = 24;
  const MARGIN = 34;
  const HALF_POWER_DB = -3;
  const DB_RINGS = [0, -10, -20, -30];
  const LINEAR_RINGS = [1, 0.5, 0.25];
  const SPOKES = Array.from({ length: 12 }, (_, i) => i * 30);
  /** Strahlen zwischen den Speichen, auf denen die Ringwerte stehen können */
  const LABEL_RAYS = [75, 105, 45, 135, 255, 285, 225, 315, 15, 165];
  /** Schmalere Keulen tragen ihre Zahl daneben statt innen. */
  const LABEL_INSIDE_DEG = 40;

  const size = $derived(Math.min(width, MAX_SIZE));
  const frame = $derived(plotFrame(width, { height: size + HEAD, left: 0, right: 0, top: 0, bottom: 0 }));
  const center = $derived<Point>([width / 2, HEAD + size / 2]);
  const radius = $derived(size / 2 - MARGIN);

  const rel = (field: number) => (scale === 'linear' ? field : 1 - Math.max(fieldToDb(field), floorDb) / floorDb);
  const ringRel = (value: number) => (scale === 'linear' ? value : 1 - value / floorDb);
  const at = (deg: number, r: number): Point => {
    const angle = (deg * Math.PI) / 180;
    return [center[0] + r * Math.cos(angle), center[1] - r * Math.sin(angle)];
  };

  const outline = $derived(
    linePath(
      samples.map((sample) => at(sample.angleDeg, rel(sample.field) * radius)),
      true
    )
  );
  const rings = $derived(scale === 'linear' ? LINEAR_RINGS : DB_RINGS);
  const halfPowerRadius = $derived(radius * (scale === 'linear' ? Math.SQRT1_2 : ringRel(HALF_POWER_DB)));

  /** Der Strahl mit dem schwächsten Feld in seiner Umgebung */
  const labelRay = $derived.by(() => {
    const strength = (ray: number) =>
      Math.max(
        ...samples.filter((s) => Math.abs(((s.angleDeg - ray + 540) % 360) - 180) <= 14).map((s) => rel(s.field))
      );
    return LABEL_RAYS.reduce((best, ray) => (strength(ray) < strength(best) - 0.05 ? ray : best));
  });

  const beam = $derived.by(() => {
    if (beamwidthDeg === undefined) return null;
    const inside = beamwidthDeg >= LABEL_INSIDE_DEG;
    const [from, to] = [mainLobeDeg - beamwidthDeg / 2, mainLobeDeg + beamwidthDeg / 2];
    const label = inside ? at(mainLobeDeg, radius * 0.6) : at(from - 13, radius * 0.72);
    return { from, to, label };
  });
</script>

<Plot {frame} aria-hidden="true">
  <SceneLabel x={width / 2} y={13} anchor="middle" tone="title" text={title} />
  {#each rings as ring (ring)}
    <circle cx={center[0]} cy={center[1]} r={ringRel(ring) * radius} class="grid" />
  {/each}
  {#each SPOKES as spoke (spoke)}
    {@const end = at(spoke, radius)}
    {@const label = at(spoke, radius + 18)}
    <line x1={center[0]} y1={center[1]} x2={end[0]} y2={end[1]} class="grid" />
    <SceneLabel x={label[0]} y={label[1] + 4} anchor="middle" tone="quiet">{spoke}°</SceneLabel>
  {/each}

  <path d={outline} fill={SERIES[0]} fill-opacity="0.14" stroke={SERIES[0]} stroke-width="2" stroke-linejoin="round" />
  <circle cx={center[0]} cy={center[1]} r={halfPowerRadius} class="half" />

  {#if beam}
    {#each [beam.from, beam.to] as edge (edge)}
      {@const end = at(edge, halfPowerRadius)}
      <line x1={center[0]} y1={center[1]} x2={end[0]} y2={end[1]} class="beam" />
    {/each}
    <path d={arcPath(center, halfPowerRadius, beam.from, beam.to)} class="beam beam--arc" />
    <SceneLabel x={beam.label[0]} y={beam.label[1] + 4} anchor="middle" tone="strong">
      {formatLocaleNumber(beamwidthDeg ?? 0, { maxFrac: 1 })}°
    </SceneLabel>
  {/if}

  <g transform="translate({center[0]} {center[1]})" class="source">
    {#if source === 'punkt'}
      <circle r="4" class="solid" />
    {:else if source === 'draht'}
      <path d="M-26 0H-3M3 0H26" stroke-width="4" />
    {:else if source === 'draht-stirn'}
      <circle r="6" class="paper" />
      <circle r="2" class="solid" />
    {:else if source === 'gruppe'}
      {#each [-24, -12, 0, 12, 24] as x (x)}<circle cx={x} r="3.5" class="solid" />{/each}
    {:else if source === 'yagi'}
      <path d="M-20 0H22M-20 -14V14M-8 -12V12M6 -10V10M20 -9V9" stroke-width="2" />
    {:else}
      <path d="M8 -18Q-14 0 8 18M-3 0H9" stroke-width="2.5" />
    {/if}
  </g>

  {#each rings as ring (ring)}
    {@const outer = ring === rings[0]}
    {@const label = at(labelRay, ringRel(ring) * radius + (outer ? 9 : 0))}
    <SceneLabel x={label[0]} y={label[1] + 4} anchor="middle" tone="plain">
      {formatLocaleNumber(ring, { maxFrac: 2 })}{outer && scale === 'db' ? ' dB' : ''}
    </SceneLabel>
  {/each}
  {@const half = at(-labelRay, halfPowerRadius)}
  <SceneLabel x={half[0]} y={half[1] + 4} anchor="middle" tone="strong">
    {scale === 'linear' ? '0,71' : '−3 dB'}
  </SceneLabel>
</Plot>

<style>
  .grid {
    fill: none;
    stroke: var(--color-grid);
  }

  .half {
    fill: none;
    stroke: var(--color-ink-muted);
    stroke-width: 1.5;
    stroke-dasharray: 5 4;
  }

  .beam {
    fill: none;
    stroke: var(--color-ink);
  }

  .beam--arc {
    stroke-width: 3;
  }

  .source {
    fill: none;
    stroke: var(--color-ink);
  }

  .source .solid {
    fill: var(--color-ink);
    stroke: var(--color-surface);
  }

  .source .paper {
    fill: var(--color-surface);
    stroke-width: 1.5;
  }
</style>
