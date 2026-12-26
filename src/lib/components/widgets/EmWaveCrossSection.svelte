<script lang="ts">
  /**
   * Querebene bei x₀, Blick von der Antenne in Ausbreitungsrichtung
   * (+y nach oben, +z nach rechts): E und H mit der Spur ihrer Pfeilspitzen,
   * linear eine Strecke, zirkular ein Kreis.
   */
  import { Plot, SERIES, plotFrame } from '$lib/components/plot';
  import Arrow from './Arrow.svelte';
  import SceneLabel from './SceneLabel.svelte';
  import { crestPhaseRad, fieldAt, isCircular, type Polarization } from './EmWaveModel';
  import { arcPath, linePath, type Point } from './shapes';

  interface Props {
    width: number;
    height: number;
    /** Phasenlage kx₀ − ωt in rad */
    thetaRad: number;
    polarization: Polarization;
  }

  let { width, height, thetaRad, polarization }: Props = $props();

  const HEAD = 46;
  /** Platz für Pfeilnamen und Achsenbuchstaben um den Kreis */
  const RIM = 34;

  const frame = $derived(plotFrame(width, { height, left: 0, right: 0, top: HEAD, bottom: 0 }));
  const center = $derived<Point>([width / 2, HEAD + (height - HEAD) / 2]);
  const radius = $derived(Math.max(20, Math.min(width / 2, (height - HEAD) / 2, 150) - RIM));
  const place = (y: number, z: number, r = radius): Point => [center[0] + z * r, center[1] - y * r];

  const circular = $derived(isCircular(polarization));
  const now = $derived(fieldAt(thetaRad, polarization));
  const crest = $derived(fieldAt(crestPhaseRad(polarization), polarization));
  const fields = $derived([
    { id: 'H', color: SERIES[2], y: now.hy, z: now.hz, top: { y: crest.hy, z: crest.hz } },
    { id: 'E', color: SERIES[1], y: now.ey, z: now.ez, top: { y: crest.ey, z: crest.ez } }
  ]);
  /** Name an der Pfeilspitze, bei linearer Polarisation fest am Ende der Spur */
  function nameAt(field: (typeof fields)[number]): Point {
    const { y, z } = circular ? field : field.top;
    const [px, py] = place(y, z, radius + 13);
    // Auf einer Achse sonst auf deren Strich
    return circular ? [px, py + 4] : [px + (Math.abs(y) > 0.5 ? 12 : 0), py + (Math.abs(z) > 0.5 ? -6 : 4)];
  }
  /** Rechter Winkel zwischen E und H */
  const corner = $derived.by(() => {
    const size = Math.hypot(now.ey, now.ez);
    if (size < 0.3) return '';
    const leg = 11 / radius;
    const [e, h] = [
      [(now.ey / size) * leg, (now.ez / size) * leg],
      [(now.hy / size) * leg, (now.hz / size) * leg]
    ];
    return linePath([place(e[0], e[1]), place(e[0] + h[0], e[1] + h[1]), place(h[0], h[1])]);
  });
  const TURN: Partial<Record<Polarization, [number, number]>> = { rhcp: [70, 20], lhcp: [110, 160] };
  const turn = $derived(TURN[polarization]);
  const turnEnd = $derived.by((): [Point, Point] | null => {
    if (!turn) return null;
    const at = (deg: number): Point => {
      const angle = (deg * Math.PI) / 180;
      const r = radius * 0.62;
      return [center[0] + r * Math.cos(angle), center[1] - r * Math.sin(angle)];
    };
    return [at(turn[1] + (turn[0] > turn[1] ? 6 : -6)), at(turn[1])];
  });
</script>

<Plot {frame} aria-hidden="true">
  <SceneLabel x={0} y={16} tone="title">Querebene bei x₀</SceneLabel>
  <SceneLabel x={0} y={33} tone="quiet">Blick in Ausbreitungsrichtung</SceneLabel>
  <path
    d={linePath([place(1, 0, radius + 26), place(-1, 0, radius + 26)]) +
      linePath([place(0, -1, radius + 26), place(0, 1, radius + 26)])}
    class="axes"
  />
  <SceneLabel x={center[0] - 7} y={center[1] - radius - 16} anchor="end" tone="quiet">y</SceneLabel>
  <SceneLabel x={center[0] + radius + 26} y={center[1] + 15} anchor="end" tone="quiet">z</SceneLabel>
  {#if circular}
    <circle cx={center[0]} cy={center[1]} r={radius} class="trace" />
    {#if turn && turnEnd}
      <path d={arcPath(center, radius * 0.62, turn[0], turn[1])} class="axes" />
      <Arrow from={turnEnd[0]} to={turnEnd[1]} color="var(--color-axis)" head={9} />
    {/if}
  {/if}
  {#each fields as field (field.id)}
    {#if !circular}
      <path
        d={linePath([place(field.top.y, field.top.z), place(-field.top.y, -field.top.z)])}
        stroke={field.color}
        stroke-width="2"
        opacity="0.35"
      />
    {/if}
    <Arrow from={center} to={place(field.y, field.z)} color={field.color} width={3} head={11} />
    {@const [x, y] = nameAt(field)}
    <SceneLabel {x} {y} anchor="middle" tone="title">{field.id}</SceneLabel>
  {/each}
  <path d={corner} class="corner" />
</Plot>

<style>
  .axes {
    fill: none;
    stroke: var(--color-axis);
  }

  .trace {
    fill: none;
    stroke: var(--color-rest);
  }

  .corner {
    fill: none;
    stroke: var(--color-ink);
  }
</style>
