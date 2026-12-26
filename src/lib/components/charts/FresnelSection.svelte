<script lang="ts">
  /**
   * Fresnel-Zone im Geländeschnitt: Zone um die Sichtlinie, gestrichelt der Teil,
   * der frei bleiben muss, dazu ein verschiebbares Hindernis auf dem Erdbuckel.
   * Gehört in einen `ChartFrame` oder `WidgetFrame` mit `interactive`.
   */
  import { scaleLinear } from 'd3-scale';
  import {
    Axis,
    Cursor,
    INITIAL_WIDTH,
    Plot,
    measureText,
    plotFrame,
    shortLength,
    shortNumber
  } from '$lib/components/plot';
  import { generateFresnelEllipse } from '$lib/components/calculators/fresnelZone.svelte';
  import type { FresnelPath } from '$lib/components/widgets/FresnelModel';
  import { FRESNEL_CLEARANCE_FRACTION } from '$lib/utils/calculations';
  import { formatFixed } from '$lib/utils/formatting';
  import { clamp } from '$lib/utils/handlers';
  import TerrainScene from './TerrainScene.svelte';
  import { earthBulgeM } from './terrain';

  interface Props {
    path: FresnelPath;
    antennaHeightM: number;
    obstacleHeightM: number;
    /** Zweite Zone einblenden */
    secondZone?: boolean;
    /** Neue Lage des Hindernisses in m vom Sender */
    onobstaclechange: (atM: number) => void;
  }

  let { path, antennaHeightM, obstacleHeightM, secondZone = false, onobstaclechange }: Props = $props();

  const GROUND_STRIP = 30;
  const SIDE = 14;
  const HALF_OBSTACLE = 12;
  /** Abstand des Hindernisnamens von der Griff-Linie und den Nachbarnamen */
  const BESIDE_LINE = 8;
  /** So viel Platz braucht ein Name zwischen zwei Linien. */
  const NAME_ROW = 18;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { kind: 'scene', left: 52, bottom: 36 }));

  const distanceM = $derived(path.d1M + path.d2M);
  const ground = (atM: number) => earthBulgeM(atM, distanceM - atM);
  const outerRadiusM = $derived(path.midRadiusM * Math.sqrt(secondZone ? 2 : 1));
  const obstacleTopM = $derived(path.bulgeM + obstacleHeightM);
  const topM = $derived(Math.max(antennaHeightM + outerRadiusM, obstacleTopM, ground(distanceM / 2)));

  const x = $derived(scaleLinear([0, distanceM], [frame.left + SIDE, frame.right - SIDE]));
  const y = $derived(scaleLinear([0, topM], [frame.bottom - GROUND_STRIP, frame.top + NAME_ROW]));

  /** Umriss einer Zone oder ihres Anteils, um die Sichtlinie gelegt */
  const outline = (n: number, share = 1) =>
    `M${generateFresnelEllipse(path.wavelengthM, distanceM, n, share)
      .map((point) => `${x(point.x).toFixed(1)},${Math.min(y(antennaHeightM + point.y), frame.bottom).toFixed(1)}`)
      .join('L')}Z`;

  /**
   * Namen der Linien, in Streckenmitte oder neben einem Maß, das dort nach oben
   * reicht. Was keinen Platz hat, entfällt.
   */
  const names = $derived.by(() => {
    const { atM, clearance } = path.tightest;
    const share = atM / distanceM;
    const at = clearance.clearanceM < 0 && Math.abs(share - 0.5) < 0.25 ? 0.25 : 0.5;
    const lineY = (radiusM: number) => y(antennaHeightM + 2 * radiusM * Math.sqrt(at * (1 - at)));
    const lines = [
      ...(secondZone ? [{ text: '2. Zone', y: lineY(outerRadiusM) }] : []),
      { text: '1. Zone', y: lineY(path.midRadiusM) },
      { text: '60 % der 1. Zone', y: lineY(path.midRadiusM * FRESNEL_CLEARANCE_FRACTION) }
    ];
    return {
      x: x(at * distanceM),
      lines: lines.filter((line, i) => i === 0 || line.y - lines[i - 1].y >= NAME_ROW)
    };
  });

  const mastLabels = $derived({
    tx: `Sender ${shortLength(antennaHeightM)}`,
    rx: `Empfänger ${shortLength(antennaHeightM)}`
  });

  /** Das Hindernis; sein Name steht neben der Griff-Linie und zwischen den Namen der Antennen. */
  const obstacle = $derived.by(() => {
    const at = x(path.d1M);
    const label = `Hindernis ${shortLength(obstacleHeightM)}`;
    const half = measureText(label, 12, 500) / 2 + BESIDE_LINE;
    const min = frame.left + SIDE + measureText(mastLabels.tx, 12, 500) + half;
    const max = frame.right - SIDE - measureText(mastLabels.rx, 12, 500) - half;
    const noteX = [at + half, at - half].map((px) => clamp(px, min, max)).find((px) => Math.abs(px - at) >= half);
    const foot = y(path.bulgeM);
    return {
      shape: `M${at - HALF_OBSTACLE},${foot + 1}L${at},${y(obstacleTopM)}L${at + HALF_OBSTACLE},${foot + 1}Z`,
      note: max >= min && noteX !== undefined ? { text: label, x: noteX } : null
    };
  });

  /** Maß an der engsten Stelle */
  const gap = $derived.by(() => {
    const { atM, clearance } = path.tightest;
    const at = x(atM);
    const from = y(antennaHeightM);
    const to = y(antennaHeightM - clearance.clearanceM);
    const free = formatFixed(Math.abs(clearance.clearanceM), 1);
    const lines = [
      clearance.clearanceM >= 0 ? `frei ${free} m` : `${free} m zu hoch`,
      `nötig ${formatFixed(clearance.radiusM * FRESNEL_CLEARANCE_FRACTION, 1)} m`
    ];
    const size = Math.max(...lines.map((line) => measureText(line, 12, 600)));
    const right = at + 18 + size <= frame.right;
    return { at, from, to, lines, x: at + (right ? 18 : -18), anchor: right ? 'start' : 'end', y: (from + to) / 2 };
  });
</script>

<Plot {frame} bind:width>
  <TerrainScene
    {x}
    {y}
    {ground}
    masts={[
      { id: 'tx', atM: 0, heightM: antennaHeightM, label: mastLabels.tx },
      { id: 'rx', atM: distanceM, heightM: antennaHeightM, label: mastLabels.rx }
    ]}
    note={obstacle.note}
  >
    {#if secondZone}<path d={outline(2)} class="second" />{/if}
    <path d={outline(1)} class="zone" />
    <path d={outline(1, FRESNEL_CLEARANCE_FRACTION)} class="needed" />
    {#if obstacleHeightM > 0}<path d={obstacle.shape} class="obstacle" />{/if}
  </TerrainScene>
  <Axis scale={y} side="left" format={shortNumber} title="Höhe (m)" grid={false} />
  <Axis scale={x} side="bottom" format={(meters) => (meters === 0 ? '0' : shortLength(meters))} grid={false} />
  <Cursor
    scale={x}
    value={path.d1M}
    label="Abstand des Hindernisses vom Sender"
    format={shortLength}
    top={y(obstacleTopM)}
    onchange={onobstaclechange}
  />
  <path d="M{gap.at - 5} {gap.from}h10M{gap.at} {gap.from}V{gap.to}M{gap.at - 5} {gap.to}h10" class="gap" />
  {#each names.lines as name, i (name.text)}
    <text x={names.x} y={name.y + (i === 0 ? -6 : 14)} text-anchor="middle">{name.text}</text>
  {/each}
  {#each gap.lines as line, i (i)}
    <text x={gap.x} y={gap.y + 16 * i - 2} text-anchor={gap.anchor} class:strong={i === 0}>{line}</text>
  {/each}
</Plot>

<style>
  .zone {
    fill: var(--color-series-1);
    fill-opacity: 0.12;
    stroke: var(--color-series-1);
    stroke-width: 1.5;
  }

  .second {
    fill: none;
    stroke: var(--color-series-2);
    stroke-width: 1.5;
  }

  .needed {
    fill: none;
    stroke: var(--color-series-1);
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }

  .obstacle {
    fill: var(--color-rest);
  }

  .gap {
    fill: none;
    stroke: var(--color-ink);
    stroke-width: 1.5;
    pointer-events: none;
  }

  text {
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 3;
    paint-order: stroke;
    pointer-events: none;
  }

  .strong {
    font-weight: 600;
  }
</style>
