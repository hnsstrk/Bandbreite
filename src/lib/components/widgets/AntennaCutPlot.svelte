<script lang="ts">
  /**
   * Dieselbe Keule als Kurve über dem Winkel: Schmale Keulen und ihre
   * Nebenkeulen sind im Polardiagramm nicht zu erkennen, hier schon.
   */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Dimension, Plot, SERIES, Series, measureText, plotFrame } from '$lib/components/plot';
  import {
    DEG_PER_RAD,
    circularAperturePattern,
    fieldToDb,
    patternField,
    type PatternConfig
  } from '$lib/utils/antennaMath';
  import { formatLocaleNumber } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';

  interface Props {
    /** Verfügbare Breite in px */
    width: number;
    height: number;
    config: PatternConfig;
    mainLobeDeg: number;
    /** Halbwertsbreite in Grad */
    beamwidthDeg: number;
  }

  let { width, height, config, mainLobeDeg, beamwidthDeg }: Props = $props();

  const STEPS = 720;
  const FLOOR_DB = -40;
  /** Der Ausschnitt reicht so viele Halbwertsbreiten nach jeder Seite. */
  const SPAN_IN_BEAMWIDTHS = 5;

  const isArray = $derived(config.type === 'array');
  const isDish = $derived(config.type === 'parabol');
  /** Gruppe: Winkel gegen die Gruppenachse; sonst gegen die Hauptrichtung */
  const domain = $derived.by((): [number, number] => {
    if (isArray) return [0, 180];
    const half = Math.min(isDish ? 90 : 180, beamwidthDeg * SPAN_IN_BEAMWIDTHS);
    return [-half, half];
  });

  const frame = $derived(plotFrame(width, { height, left: 44, right: 16, top: 34, bottom: 46 }));
  const x = $derived(scaleLinear(domain, [frame.left, frame.right]));
  const y = $derived(scaleLinear([FLOOR_DB, 4], [frame.bottom, frame.top]));

  const angles = $derived(
    Array.from({ length: STEPS + 1 }, (_, i) => domain[0] + ((domain[1] - domain[0]) * i) / STEPS)
  );
  const lines = $derived([
    ...(isDish
      ? [
          {
            id: 'apertur',
            color: SERIES[1],
            points: angles.map((deg) => ({ x: deg, y: fieldToDb(circularAperturePattern(deg, beamwidthDeg)) }))
          }
        ]
      : []),
    {
      id: 'keule',
      color: SERIES[0],
      points: angles.map((deg) => ({ x: deg, y: fieldToDb(patternField(config, deg / DEG_PER_RAD)) }))
    }
  ]);
  /** Gespiegelte Hauptkeulen der Gruppe liegen unter 180°. */
  const peak = $derived(isArray ? (mainLobeDeg > 180 ? 360 - mainLobeDeg : mainLobeDeg) : 0);
  const edges = $derived([Math.max(domain[0], peak - beamwidthDeg / 2), Math.min(domain[1], peak + beamwidthDeg / 2)]);
  const degrees = (value: number) => `${formatLocaleNumber(value, { maxFrac: beamwidthDeg < 5 ? 2 : 1 })}°`;
  /** Erste Nebenkeule der Kreisapertur bei u = 5,14 */
  const sideLobeDeg = $derived(
    Math.asin(Math.min(1, (5.136 / 1.6163) * Math.sin(beamwidthDeg / 2 / DEG_PER_RAD))) * DEG_PER_RAD
  );

  const LINE_HEIGHT = 16;
  /** Luft zwischen Text und Kurve in px */
  const CLEARANCE = 8;

  /** Rand der Hauptkeule in der Bildhöhe `atY`, vom Scheitel nach rechts (1) oder links (−1) */
  function lobeEdge(atY: number, direction: 1 | -1): number {
    const level = y.invert(atY);
    const step = (domain[1] - domain[0]) / STEPS;
    let deg = peak;
    while (
      deg + direction * step >= domain[0] &&
      deg + direction * step <= domain[1] &&
      fieldToDb(patternField(config, deg / DEG_PER_RAD)) >= level
    ) {
      deg += direction * step;
    }
    return x(deg);
  }

  const HALF_POWER_TEXT = '−3 dB';
  /** Rechtes Ende von „−3 dB“ über seiner Linie: so weit rechts, wie keine Keule hindurchläuft. */
  const halfPowerX = $derived.by(() => {
    const textWidth = measureText(HALF_POWER_TEXT, 12, 600);
    const lobes = lines.flatMap((line) => line.points.filter((point) => point.y >= -3).map((point) => x(point.x)));
    const free = (end: number) => !lobes.some((at) => at > end - textWidth - 4 && at < end + 4);
    for (let end = frame.right - 2; end - textWidth > frame.left; end -= 4) if (free(end)) return end;
    return frame.right - 2;
  });

  /** Die Halbwertsbreite steht unter ihrer Maßlinie: in der Keule oder, wenn sie zu schmal ist, daneben. */
  const widthText = $derived(degrees(beamwidthDeg));
  const widthLabel = $derived.by(() => {
    const textWidth = measureText(widthText);
    const baseline = y(-3) + LINE_HEIGHT;
    const [from, to] = [x(edges[0]), x(edges[1])];
    if (to - from >= textWidth + 2 * CLEARANCE) return { x: (from + to - textWidth) / 2, y: baseline };
    const right = lobeEdge(baseline, 1) + CLEARANCE;
    if (right + textWidth <= frame.right) return { x: right, y: baseline };
    return { x: lobeEdge(baseline, -1) - CLEARANCE - textWidth, y: baseline };
  });

  const SIDE_LOBE_DB = -17.6;
  const SIDE_LOBE_TEXT = ['1. Nebenkeule', '−17,6 dB'];
  /** Text über der Nebenkeule; bei breiter Hauptkeule rückt er nach oben, bis er rechts neben sie passt. */
  const sideLobe = $derived.by(() => {
    const textWidth = measureText(SIDE_LOBE_TEXT[0], 12, 600);
    const target = { x: x(sideLobeDeg), y: y(SIDE_LOBE_DB) };
    const last = frame.right - 2 - textWidth;
    const highest = y(-3) + 2 * LINE_HEIGHT;
    let baseline = target.y - CLEARANCE;
    while (baseline > highest && lobeEdge(baseline + 4, 1) + CLEARANCE > last) baseline -= 2;
    const left = Math.min(last, Math.max(target.x - textWidth / 2, lobeEdge(baseline + 4, 1) + CLEARANCE));
    return { x: left, y: baseline, target, raised: target.y - baseline > 2 * CLEARANCE };
  });
</script>

<Plot {frame} aria-hidden="true">
  <SceneLabel x={0} y={13} tone="title">Pegel in dB über dem Winkel</SceneLabel>
  <Axis
    scale={x}
    side="bottom"
    format={degrees}
    title={isArray ? 'Winkel gegen die Gruppenachse' : 'Winkel gegen die Hauptrichtung'}
    values={isArray ? [0, 30, 60, 90, 120, 150, 180] : undefined}
  />
  <Axis scale={y} side="left" values={[0, -10, -20, -30, -40]} format={(v) => formatLocaleNumber(v)} />
  <line x1={frame.left} x2={frame.right} y1={y(-3)} y2={y(-3)} class="half-power" />
  <Series {x} {y} {lines} />
  <SceneLabel x={halfPowerX} y={y(-3) - 6} anchor="end" tone="strong" text={HALF_POWER_TEXT} />
  {#if x(edges[1]) - x(edges[0]) > 8}
    <Dimension from={x(edges[0])} to={x(edges[1])} at={y(-3)} label="" color="var(--color-ink)" />
    <SceneLabel x={widthLabel.x} y={widthLabel.y} text={widthText} />
  {/if}
  {#if isDish}
    {#if sideLobe.raised}
      <line
        x1={sideLobe.target.x}
        x2={sideLobe.target.x}
        y1={sideLobe.y + 6}
        y2={sideLobe.target.y - 3}
        stroke="var(--color-ink-muted)"
      />
    {/if}
    {#each SIDE_LOBE_TEXT as text, i (text)}
      <SceneLabel x={sideLobe.x} y={sideLobe.y - (1 - i) * LINE_HEIGHT} tone="strong" {text} />
    {/each}
    <SceneLabel x={x(-beamwidthDeg) - 8} y={y(-12) + 4} anchor="end" tone="strong">Näherung</SceneLabel>
  {/if}
</Plot>

<style>
  .half-power {
    stroke: var(--color-ink-muted);
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }
</style>
