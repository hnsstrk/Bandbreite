<script lang="ts">
  /**
   * Raumwelle über gekrümmter Erde: ein Fächer von Strahlen, der eingestellte
   * Strahl hervorgehoben, Bodenwelle und tote Zone am Boden.
   * Rechnung und Geometrie stehen in `skyWaveRays.ts`.
   */
  import { INITIAL_WIDTH, Plot, plotFrame, shortNumber } from '$lib/components/plot';
  import { estimateGroundWaveRangeKm } from '$lib/data/propagation';
  import {
    arcPath,
    earthView,
    groundDistanceAtHeightKm,
    landingRangeKm,
    rayPath,
    reflectingLayers,
    traceRay,
    type IonosphereState
  } from './skyWaveRays';

  interface Props {
    frequencyMHz: number;
    elevationDeg: number;
    ionosphere: IonosphereState;
    /** Kleine Fassung im Vergleich der Wege: kürzere Strecke, weniger Strahlen */
    small?: boolean;
  }

  let { frequencyMHz, elevationDeg, ionosphere, small = false }: Props = $props();

  const TOP_KM = 360;
  const D_LAYER_KM = [60, 90] as const;
  const FAN_DEG = [3, 10, 20, 30, 45, 60, 80];
  const SMALL_FAN_DEG = [5, 15, 30, 60];
  /** In der Erde stehen Entfernungen und der Name der toten Zone. */
  const EARTH_STRIP = 46;
  /** Kürzer als so viele Pixel trägt ein Bodenabschnitt keinen Namen. */
  const MIN_NAME = 90;
  /** Zeilenabstand der Schichtnamen in px */
  const LINE = 14;

  let width = $state(INITIAL_WIDTH);
  const spanKm = $derived(small ? 3000 : 4000);
  const frame = $derived(
    small
      ? plotFrame(width, { height: 210, top: 8, bottom: 0, left: 8, right: 44 })
      : plotFrame(width, {
          kind: 'scene',
          top: 12,
          bottom: 0,
          left: 24,
          right: width < 700 ? 40 : 120
        })
  );
  const view = $derived(
    earthView(
      {
        left: frame.left,
        right: frame.right,
        top: frame.top,
        bottom: frame.bottom - EARTH_STRIP
      },
      spanKm,
      TOP_KM
    )
  );
  const layers = $derived(reflectingLayers(ionosphere));
  const rays = $derived(
    (small ? SMALL_FAN_DEG : FAN_DEG).map((elevation) => traceRay(elevation, frequencyMHz, ionosphere))
  );
  const chosen = $derived(traceRay(elevationDeg, frequencyMHz, ionosphere));
  const range = $derived(landingRangeKm(frequencyMHz, ionosphere));
  const groundWaveKm = $derived(estimateGroundWaveRangeKm(frequencyMHz * 1e6));
  const deadZone = $derived(
    range && range.minKm > groundWaveKm && groundWaveKm < spanKm
      ? { from: groundWaveKm, to: Math.min(range.minKm, spanKm) }
      : null
  );
  const deadZoneLabel = $derived.by(() => {
    if (!deadZone) return null;
    const from = view.point(deadZone.from, 0);
    const to = view.point(deadZone.to, 0);
    if (to.x - from.x < MIN_NAME) return null;
    return { x: (from.x + to.x) / 2, y: frame.bottom - 6 };
  });
  const ticks = $derived(Array.from({ length: spanKm / 1000 + 1 }, (_, i) => i * 1000));
  const earth = $derived(
    `${arcPath(view, 0, spanKm, 0)}L${view.point(spanKm, 0).x} ${frame.height}L${view.point(0, 0).x} ${frame.height}Z`
  );
  const dLayer = $derived(
    `${arcPath(view, 0, spanKm, D_LAYER_KM[1])}${arcPath(view, spanKm, 0, D_LAYER_KM[0]).replace('M', 'L')}Z`
  );
  const absorbed = $derived(rays.some((ray) => ray.outcome === 'absorbiert'));
  /** Name für die gestrichelten Strahlen, am Ende des flachsten von ihnen */
  const escaping = $derived.by(() => {
    const ray = small || frame.compact ? null : rays.find((r) => r.outcome === 'durchgehend');
    return ray ? view.point(groundDistanceAtHeightKm(ray.elevationDeg, TOP_KM), TOP_KM) : null;
  });
  const landing = $derived(
    chosen.landingKm === null || chosen.landingKm > spanKm ? null : view.point(chosen.landingKm, 0)
  );
</script>

<Plot {frame} bind:width>
  {#if !ionosphere.isNight}
    {@const at = view.point(spanKm, 75)}
    <path d={dLayer} class="absorber" />
    {#if view.point(spanKm, 75).y - view.point(spanKm, 110).y > LINE}<text x={at.x + 8} y={at.y + 4}
        >{absorbed && !frame.compact && !small ? 'D, absorbiert' : 'D'}</text
      >{/if}
  {/if}
  {#each layers as layer (layer.id)}
    {@const at = view.point(spanKm, layer.heightKm)}
    <path d={arcPath(view, 0, spanKm, layer.heightKm)} class="layer" class:layer--sporadic={layer.id === 'es'} />
    <text x={at.x + 8} y={at.y + 4} class="strong">
      {frame.compact && layer.id === 'es' ? 'Es' : layer.name}
    </text>
  {/each}

  {#each rays as ray (ray.elevationDeg)}
    <path d={rayPath(view, ray, TOP_KM)} class="ray ray--{ray.outcome}" />
  {/each}

  {#if escaping}<text x={escaping.x + 10} y={escaping.y + 4} class="halo">laufen ins All</text>{/if}

  <path d={earth} class="earth" />
  <path d={arcPath(view, 0, Math.min(groundWaveKm, spanKm), 0)} class="ground-wave" />
  {#if deadZone}
    <path d={arcPath(view, deadZone.from, deadZone.to, 0)} class="dead-zone" />
  {/if}
  {#if deadZoneLabel && range}
    <text x={deadZoneLabel.x} y={deadZoneLabel.y} text-anchor="middle" class="strong">
      {small || frame.compact ? 'tote Zone' : `tote Zone bis ${shortNumber(range.minKm, 4)} km`}
    </text>
  {/if}
  {#each ticks as km (km)}
    {@const at = view.point(km, 0)}
    <line x1={at.x} x2={at.x} y1={at.y} y2={at.y + 6} class="tick" />
    {#if !small || km === 0 || km === spanKm}
      <text x={at.x} y={at.y + 20} text-anchor={km < spanKm / 2 ? 'start' : km > spanKm / 2 ? 'end' : 'middle'}>
        {km === 0 ? 'Sender' : `${shortNumber(km, 4)} km`}
      </text>
    {/if}
  {/each}

  {#if !small}
    <path d={rayPath(view, chosen, TOP_KM)} class="chosen" />
    {#if landing}<circle cx={landing.x} cy={landing.y} r="5" class="landing" />{/if}
  {/if}
</Plot>

<style>
  .earth {
    fill: var(--color-band);
    stroke: var(--color-ink);
  }

  .absorber {
    fill: var(--color-elevated);
  }

  .layer {
    fill: none;
    stroke: var(--color-line-strong);
    stroke-width: 1.5;
  }

  .layer--sporadic {
    stroke-width: 4;
    stroke-dasharray: 60 24;
  }

  .ray {
    fill: none;
    stroke: var(--color-sky-wave);
    stroke-width: 1.5;
  }

  .ray--durchgehend,
  .ray--absorbiert {
    stroke: var(--color-ink-subtle);
    stroke-dasharray: 4 4;
  }

  .chosen {
    fill: none;
    stroke: var(--color-marker);
    stroke-width: 3;
  }

  .landing {
    fill: var(--color-marker);
    stroke: var(--color-surface);
    stroke-width: 2;
  }

  .ground-wave {
    fill: none;
    stroke: var(--color-ground-wave);
    stroke-width: 6;
  }

  .dead-zone {
    fill: none;
    stroke: var(--color-ink);
    stroke-width: 4;
    stroke-dasharray: 3 5;
  }

  .tick {
    stroke: var(--color-ink-muted);
  }

  text {
    font-size: 12px;
    fill: var(--color-ink-muted);
  }

  .halo {
    stroke: var(--color-surface);
    stroke-width: 4;
    paint-order: stroke;
  }

  .strong {
    font-weight: 600;
    fill: var(--color-ink);
  }
</style>
