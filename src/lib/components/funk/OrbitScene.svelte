<script lang="ts">
  /**
   * Bühne des Orbit-Rechners: Erde, die drei üblichen Bahnhöhen und die
   * eingestellte Bahn im selben Maßstab. Satellit, Bodenstation am Rand der
   * Ausleuchtzone, Schrägentfernung, Laufzeit und Elevation stehen im Bild.
   *
   * Niedrige Bahnen liegen in der Gesamtansicht dicht an der Erde; für sie gibt
   * es die Nahansicht. Winkel und Entfernungen kommen aus `utils/orbitMath.ts`.
   */
  import { INITIAL_WIDTH, Plot, measureText, plotFrame } from '$lib/components/plot';
  import Button from '$lib/components/ui/Button.svelte';
  import { EARTH_RADIUS_EQUATORIAL } from '$lib/data/constants';
  import { GEO_ALTITUDE_M, GPS_ALTITUDE_M, STARLINK_ALTITUDE_M } from '$lib/data/satelliteSystems';
  import { formatNumber } from '$lib/utils/formatting';
  import { clamp } from '$lib/utils/handlers';
  import {
    elevationFromCentralAngle,
    orbitRadius,
    propagationDelay,
    slantRangeFromCentralAngle
  } from '$lib/utils/orbitMath';

  interface Props {
    altitudeM: number;
    /** Halber Zentriwinkel der Ausleuchtzone in Grad. */
    centralAngleDeg: number;
    /** Beschriftung der Bahn, z. B. „geostationär". */
    labelDE: string;
  }

  let { altitudeM, centralAngleDeg, labelDE }: Props = $props();

  const REFERENCES = [
    { name: 'LEO', altitudeM: STARLINK_ALTITUDE_M },
    { name: 'MEO', altitudeM: GPS_ALTITUDE_M },
    { name: 'GEO', altitudeM: GEO_ALTITUDE_M }
  ];
  /** Bis zu dieser Bahnhöhe startet die Nahansicht. */
  const CLOSE_BELOW_M = 5_000_000;
  const DEG = Math.PI / 180;
  const EARTH = EARTH_RADIUS_EQUATORIAL;

  let chosenView = $state<'alle' | 'nah' | null>(null);
  const view = $derived(chosenView ?? (altitudeM < CLOSE_BELOW_M ? 'nah' : 'alle'));

  const gammaDeg = $derived(clamp(centralAngleDeg || 0, 0, 89.9));
  const elevationDeg = $derived(elevationFromCentralAngle(altitudeM, gammaDeg));
  const slantM = $derived(slantRangeFromCentralAngle(altitudeM, gammaDeg));

  let width = $state(INITIAL_WIDTH);
  const compact = $derived(plotFrame(width, { height: 1 }).compact);
  /** Halbe Breite und Tiefe der Nahansicht in m: Ausleuchtzone und Bahnhöhe */
  const near = $derived({
    halfWidth: Math.max(EARTH * Math.sin(gammaDeg * DEG), altitudeM * 0.5),
    depth: orbitRadius(altitudeM) - EARTH * Math.cos(gammaDeg * DEG)
  });
  const height = $derived.by(() => {
    const full = compact ? 320 : 420;
    if (view === 'alle') return full;
    return clamp((near.depth * (width / 2 - 30)) / near.halfWidth + 100, 200, full);
  });
  const frame = $derived(plotFrame(width, { height, left: 0, right: 0, top: 0, bottom: 0 }));

  /**
   * Maßstab (px je m) und Erdmittelpunkt. In der Gesamtansicht steht der
   * Satellit rechts, in der Nahansicht oben: So füllt die flache Ausleuchtzone
   * einer niedrigen Bahn die Breite.
   */
  const scene = $derived.by(() => {
    const orbit = orbitRadius(altitudeM);
    if (view === 'alle') {
      const from = -EARTH * 1.15;
      const scale = (width - 24) / (Math.max(orbit, orbitRadius(GEO_ALTITUDE_M)) - from);
      return { near: false, scale, cx: -from * scale, cy: height / 2 };
    }
    const scale = Math.min((width / 2 - 30) / near.halfWidth, (height - 90) / near.depth);
    return { near: true, scale, cx: width / 2, cy: 40 + orbit * scale };
  });
  const cx = $derived(scene.cx);
  const cy = $derived(scene.cy);
  const earthPx = $derived(EARTH * scene.scale);
  const orbitPx = $derived(orbitRadius(altitudeM) * scene.scale);

  /** Punkt im Abstand `radius` (px) vom Erdmittelpunkt; `angle` von der Achse Erde–Satellit aus */
  function place(radius: number, angle: number): { x: number; y: number } {
    const turned = angle + (scene.near ? Math.PI / 2 : 0);
    return { x: cx + radius * Math.cos(turned), y: cy - radius * Math.sin(turned) };
  }
  const sat = $derived(place(orbitPx, 0));
  /** Bodenstation am Rand der Ausleuchtzone, `opposite` am anderen Rand */
  const station = $derived(place(earthPx, gammaDeg * DEG));
  const opposite = $derived(place(earthPx, -gammaDeg * DEG));

  /** Richtung des Horizonts zum Satelliten hin und die der Sichtlinie */
  const horizonAngle = $derived(Math.PI / 2 - gammaDeg * DEG - (scene.near ? Math.PI / 2 : 0));
  const sightAngle = $derived(Math.atan2(sat.y - station.y, sat.x - station.x));
  const ARC = 46;
  const onRay = (angle: number, length: number) =>
    `${station.x + length * Math.cos(angle)} ${station.y + length * Math.sin(angle)}`;

  /** Bezugsbahnen mit Namen dort, wo der Kreis den unteren Rand trifft */
  const rings = $derived(
    REFERENCES.map((ring) => {
      const r = orbitRadius(ring.altitudeM) * scene.scale;
      const nameY = Math.min(height - 10, cy + r + 16);
      const dy = nameY - cy;
      const text = `${ring.name} ${formatNumber(ring.altitudeM / 1000, 0)} km`;
      const x = cx + (r > dy ? Math.sqrt(r * r - dy * dy) : 0);
      return { ...ring, r, text, x, y: nameY, half: measureText(text, 12, 400) / 2 };
    })
  );

  const stationText = $derived(`Station, ${formatNumber(elevationDeg, 0)}° Elevation`);
  const satText = $derived(`${labelDE}, ${formatNumber(altitudeM / 1000, 0)} km`);
  const slantText = $derived(
    `${formatNumber(slantM / 1000, 0)} km, ${formatNumber(propagationDelay(slantM) * 1000, 1)} ms`
  );
  /** Maß an der Mitte der Sichtlinie: darüber, in der Nahansicht links daneben */
  const slantAt = $derived.by(() => {
    const half = measureText(slantText, 13, 600) / 2 + 4;
    const x = (station.x + sat.x) / 2 - (scene.near ? half : 0);
    return { x: clamp(x, half, width - half), y: Math.max(16, (station.y + sat.y) / 2 - 14) };
  });
</script>

<div class="views" role="group" aria-label="Ausschnitt">
  <Button size="sm" pressed={view === 'alle'} onclick={() => (chosenView = 'alle')}>Alle Bahnen</Button>
  <Button size="sm" pressed={view === 'nah'} onclick={() => (chosenView = 'nah')}>Nahansicht</Button>
</div>

<Plot {frame} bind:width>
  <circle {cx} {cy} r={earthPx} class="earth" />
  {#if view === 'alle'}
    <text x={cx} y={cy + 4} text-anchor="middle">Erde</text>
    {#each rings as ring (ring.name)}
      <circle {cx} {cy} r={ring.r} class="ring" />
    {/each}
  {:else}
    <text x={cx} y={height - 12} text-anchor="middle">Erde</text>
  {/if}
  <circle {cx} {cy} r={orbitPx} class="orbit" />
  {#if view === 'alle'}
    {#each rings as ring (ring.name)}
      <text x={clamp(ring.x, ring.half + 4, width - ring.half - 4)} y={ring.y} text-anchor="middle" class="halo">
        {ring.text}
      </text>
    {/each}
  {/if}

  <path d="M{station.x} {station.y}A{earthPx} {earthPx} 0 0 1 {opposite.x} {opposite.y}" class="footprint" />
  <path d="M{station.x} {station.y}L{sat.x} {sat.y}" class="sight" />
  <path d="M{opposite.x} {opposite.y}L{sat.x} {sat.y}" class="edge" />

  <!-- Horizont der Bodenstation und Elevationswinkel -->
  <path d="M{station.x} {station.y}L{onRay(horizonAngle, ARC + 34)}" class="horizon" />
  <path d="M{onRay(horizonAngle, ARC)}A{ARC} {ARC} 0 0 0 {onRay(sightAngle, ARC)}" class="angle" />

  <circle cx={station.x} cy={station.y} r="5" class="station" />
  <text
    x={scene.near ? Math.max(4, station.x - 4) : Math.max(measureText(stationText, 12, 400) + 4, station.x - 8)}
    y={scene.near ? Math.min(height - 8, station.y + 24) : station.y - 12}
    text-anchor={scene.near ? 'start' : 'end'}
    class="halo"
  >
    {stationText}
  </text>
  <text x={slantAt.x} y={slantAt.y} text-anchor="middle" class="halo measure">{slantText}</text>

  <g transform="translate({sat.x} {sat.y}) rotate({scene.near ? 90 : 0})" class="satellite">
    <rect x="-5" y="-6" width="10" height="12" />
    <rect x="-3" y="-18" width="6" height="9" />
    <rect x="-3" y="9" width="6" height="9" />
  </g>
  <text
    x={scene.near ? sat.x : sat.x - 12}
    y={scene.near ? sat.y - 18 : sat.y + 36}
    text-anchor={scene.near ? 'middle' : 'end'}
    class="halo measure"
  >
    {satText}
  </text>
</Plot>

<style>
  .views {
    display: flex;
    gap: 0.375rem;
    margin-bottom: 0.5rem;
  }

  .earth {
    fill: var(--color-band);
    stroke: var(--color-ink);
  }

  .ring,
  .orbit,
  .sight,
  .edge,
  .horizon,
  .angle,
  .footprint {
    fill: none;
  }

  .ring {
    stroke: var(--color-line-strong);
  }

  .orbit {
    stroke: var(--color-ink);
    stroke-width: 2;
  }

  .footprint {
    stroke: var(--color-series-1);
    stroke-width: 5;
  }

  .sight {
    stroke: var(--color-series-1);
    stroke-width: 2;
  }

  .edge {
    stroke: var(--color-series-1);
  }

  .horizon,
  .angle {
    stroke: var(--color-ink-muted);
  }

  .horizon {
    stroke-dasharray: 4 3;
  }

  .station {
    fill: var(--color-surface);
    stroke: var(--color-ink);
    stroke-width: 2;
  }

  .satellite rect {
    fill: var(--color-ink);
  }

  .halo {
    stroke: var(--color-surface);
    stroke-width: 4;
    paint-order: stroke;
  }

  .measure {
    font-size: 13px;
    font-weight: 600;
    fill: var(--color-ink);
  }
</style>
