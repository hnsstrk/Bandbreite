<script lang="ts">
  /** Kompassrose mit umlaufender Keule, Luftfahrzeug auf dem Radial und eingestelltem Kurs. */
  import { MARKER, Plot, SERIES, plotFrame } from '$lib/components/plot';
  import Arrow from './Arrow.svelte';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath, type Point } from './shapes';

  interface Props {
    width: number;
    radialDeg: number;
    obsDeg: number;
    /** Richtung der Keule in Grad, 0 = Nord */
    beamDeg: number;
  }

  let { width, radialDeg, obsDeg, beamDeg }: Props = $props();

  const NAMES: Record<number, string> = { 0: 'N', 90: 'O', 180: 'S', 270: 'W' };
  const TICKS = Array.from({ length: 12 }, (_, i) => i * 30);
  /** Tiefe der Modulation des schematischen Diagramms r = 1 + m·cos(θ) */
  const PATTERN_DEPTH = 0.6;

  const frame = $derived(plotFrame(width, { height: width, left: 0, right: 0, top: 0, bottom: 0 }));
  const middle = $derived(width / 2);
  const radius = $derived(width / 2 - 22);
  const point = (bearingDeg: number, distance: number): Point => {
    const angle = (bearingDeg * Math.PI) / 180;
    return [middle + distance * Math.sin(angle), middle - distance * Math.cos(angle)];
  };
  const pattern = $derived(
    linePath(
      Array.from({ length: 73 }, (_, i) => {
        const offset = i * 5;
        const gain = (1 + PATTERN_DEPTH * Math.cos((offset * Math.PI) / 180)) / (1 + PATTERN_DEPTH);
        return point(beamDeg + offset, gain * radius * 0.66);
      }),
      true
    )
  );
  const aircraft = $derived(point(radialDeg, radius * 0.84));
  const course = $derived([point(obsDeg + 180, radius - 12), point(obsDeg, radius - 12)]);
  const courseName = $derived(point(obsDeg + 180 + 14, radius * 0.8));
</script>

<Plot {frame} aria-hidden="true">
  <circle cx={middle} cy={middle} r={radius} class="rose" />
  {#each TICKS as tick (tick)}
    {@const [x1, y1] = point(tick, radius)}
    {@const [x2, y2] = point(tick, radius - 7)}
    {@const [tx, ty] = point(tick, radius + 13)}
    <line {x1} {y1} {x2} {y2} class="tick" />
    <SceneLabel x={tx} y={ty + 4} anchor="middle" tone={NAMES[tick] ? 'strong' : 'quiet'}
      >{NAMES[tick] ?? tick}</SceneLabel
    >
  {/each}
  <path d={pattern} class="pattern" fill={SERIES[1]} stroke={SERIES[1]} />
  <Arrow from={[middle, middle]} to={point(beamDeg, radius * 0.66)} color={SERIES[1]} width={2} />
  <g class="course"><Arrow from={course[0]} to={course[1]} color="var(--color-ink-muted)" width={1.5} /></g>
  <path d={linePath([[middle, middle], aircraft])} class="radial" stroke={MARKER} />
  <g transform="translate({aircraft[0]} {aircraft[1]})">
    <path
      d="M0 -12L2.5 -5L12 1V4L2.5 2L2 8L5 11V13L0 11.5L-5 13V11L-2 8L-2.5 2L-12 4V1L-2.5 -5Z"
      class="aircraft"
      transform="rotate({obsDeg})"
    />
  </g>
  <circle cx={middle} cy={middle} r="5" class="station" />
  <SceneLabel x={middle + 9} y={middle + 18} tone="strong">VOR</SceneLabel>
  <SceneLabel x={courseName[0]} y={courseName[1]} anchor="middle" tone="quiet">Kurs</SceneLabel>
</Plot>

<style>
  .rose {
    fill: none;
    stroke: var(--color-line-strong);
  }

  .tick {
    stroke: var(--color-ink-muted);
  }

  .pattern {
    fill-opacity: 0.14;
    stroke-width: 1.5;
  }

  .course {
    stroke-dasharray: 5 4;
  }

  .radial {
    fill: none;
    stroke-width: 2;
  }

  .aircraft {
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 1;
  }

  .station {
    fill: var(--color-ink);
  }
</style>
