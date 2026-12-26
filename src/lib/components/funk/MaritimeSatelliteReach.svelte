<script lang="ts">
  /**
   * Erde von der Seite: Wie weit reicht der Satellitendienst an Bord? Ein
   * geostationärer Satellit steht jenseits von rund 76° Breite zu tief, dort
   * beginnt das Seegebiet A4. Satelliten auf Bahnen über die Pole erreichen jede
   * Breite. Erde, Winkel und Bahnen stehen im selben Maßstab.
   */
  import { Plot, plotFrame } from '$lib/components/plot';
  import { EARTH_RADIUS_EQUATORIAL } from '$lib/data/constants';
  import { GEO_ALTITUDE_M, IRIDIUM_ALTITUDE_M } from '$lib/data/satelliteSystems';
  import { formatNumber } from '$lib/utils/formatting';
  import { centralAngle, orbitRadius } from '$lib/utils/orbitMath';

  interface Props {
    /** Satelliten auf Bahnen über die Pole statt über dem Äquator */
    polar: boolean;
  }

  let { polar }: Props = $props();

  /** Annahme: Elevation, ab der eine geostationäre Verbindung auf See trägt */
  const MIN_ELEVATION_DEG = 5;
  const DEG = Math.PI / 180;

  let width = $state(340);
  const earth = $derived(plotFrame(width, { height: 320, left: 0, right: 0, top: 0, bottom: 0 }));
  const center = $derived({ x: Math.min(150, earth.width * 0.44), y: earth.height / 2 + 4 });
  const R = 104;
  const limitDeg = centralAngle(GEO_ALTITUDE_M, MIN_ELEVATION_DEG);
  const geoDistance = (R * orbitRadius(GEO_ALTITUDE_M)) / EARTH_RADIUS_EQUATORIAL;
  const polarRadius = (R * orbitRadius(IRIDIUM_ALTITUDE_M)) / EARTH_RADIUS_EQUATORIAL;

  const onLimb = (latitudeDeg: number, r = R) => ({
    x: center.x + r * Math.cos(latitudeDeg * DEG),
    y: center.y - r * Math.sin(latitudeDeg * DEG)
  });
  /** Bogen auf dem Erdrand von Breite `from` bis `to`, über den rechten Rand gezählt */
  const limbArc = (from: number, to: number) => {
    const [p, q] = [onLimb(from), onLimb(to)];
    return `M${p.x} ${p.y}A${R} ${R} 0 0 0 ${q.x} ${q.y}`;
  };
  /** Sichtlinie vom Erdrand zum Satelliten, am Bildrand abgeschnitten */
  const rays = $derived(
    [limitDeg, -limitDeg].map((latitude) => {
      const start = onLimb(latitude);
      const share = (earth.width - start.x) / (center.x + geoDistance - start.x);
      return { ...start, x2: earth.width, y2: start.y + share * (center.y - start.y) };
    })
  );
</script>

<Plot frame={earth} bind:width aria-hidden="true" class="reach">
  <circle cx={center.x} cy={center.y} r={R} class="earth" />
  <line x1={center.x - R} x2={center.x + R} y1={center.y} y2={center.y} class="thin" />
  <text x={center.x - R + 8} y={center.y - 6}>Äquator</text>
  <text x={center.x} y={center.y - 50} text-anchor="middle" class="area">A3</text>
  {#if !polar}
    {#each rays as ray (ray.y)}<line x1={ray.x} y1={ray.y} x2={ray.x2} y2={ray.y2} class="ray" />{/each}
    <path d={limbArc(limitDeg, 180 - limitDeg)} class="polar" />
    <path d={limbArc(-(180 - limitDeg), -limitDeg)} class="polar" />
    <text x={center.x} y={center.y - R - 14} text-anchor="middle" class="area">A4</text>
    <text x={center.x} y={center.y + R + 28} text-anchor="middle" class="area">A4</text>
    <text x={onLimb(limitDeg).x + 12} y={onLimb(limitDeg).y - 8}>{formatNumber(limitDeg, 0)}° Nord</text>
    <text x={onLimb(limitDeg).x + 12} y={onLimb(-limitDeg).y + 18}>{formatNumber(limitDeg, 0)}° Süd</text>
    <text x={earth.width - 4} y={center.y - 16} text-anchor="end">zum</text>
    <text x={earth.width - 4} y={center.y} text-anchor="end">Satelliten →</text>
    <text x={earth.width - 4} y={center.y + 16} text-anchor="end" class="minor">
      {formatNumber(GEO_ALTITUDE_M / 1000, 0)} km
    </text>
  {:else}
    <circle cx={center.x} cy={center.y} r={polarRadius} class="orbit" />
    {#each [90, 30, -30, -90, -150, 150] as latitude (latitude)}
      {@const p = onLimb(latitude, polarRadius)}
      <circle cx={p.x} cy={p.y} r="4" class="satellite" />
    {/each}
    <text x={center.x + polarRadius + 14} y={center.y - 8}>Bahn über</text>
    <text x={center.x + polarRadius + 14} y={center.y + 8}>die Pole</text>
    <text x={center.x + polarRadius + 14} y={center.y + 24} class="minor">
      {formatNumber(IRIDIUM_ALTITUDE_M / 1000, 0)} km
    </text>
  {/if}
</Plot>

<style>
  /* Breiter liefen die Sichtlinien zusammen, und der Text stünde darauf. */
  :global(.reach) {
    max-width: 21.25rem;
  }

  .earth {
    fill: var(--color-band);
    stroke: var(--color-ink);
  }

  .satellite {
    fill: var(--color-ink);
    stroke: var(--color-surface);
  }

  .area {
    font-size: 16px;
    font-weight: 600;
    fill: var(--color-ink);
  }

  .minor {
    font-size: 11px;
    fill: var(--color-ink-subtle);
  }

  .thin {
    stroke: var(--color-line-strong);
  }

  .ray {
    stroke: var(--color-line-of-sight);
    stroke-width: 2;
  }

  .polar {
    fill: none;
    stroke: var(--color-series-3);
    stroke-width: 7;
  }

  .orbit {
    fill: none;
    stroke: var(--color-line-of-sight);
    stroke-width: 1.5;
  }
</style>
