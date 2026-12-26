<script lang="ts">
  /**
   * Richtdiagramm eines Parabolspiegels: Gewinn über dem Winkel gegen die
   * Hauptrichtung. Links oben der Spiegel im Schnitt mit seinem Durchmesser.
   */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Dimension, INITIAL_WIDTH, MARKER, Marks, Plot, SERIES, Series, plotFrame } from '$lib/components/plot';
  import { gainPattern } from '$lib/components/calculators/antennaGain.svelte';
  import { powerRatioToDb } from '$lib/utils/decibel';
  import { clamp } from '$lib/utils/handlers';
  import { formatAngle, formatDistance, formatFixed, formatLocaleNumber } from '$lib/utils/formatting';
  import ChartFrame from './ChartFrame.svelte';

  interface Props {
    diameterM: number;
    gainDbi: number;
    beamwidthDeg: number;
  }

  let { diameterM, gainDbi, beamwidthDeg }: Props = $props();

  /** Dynamik der Achse; breite Keulen fallen bis 90° nur wenig ab */
  const SPAN_DB = [20, 40] as const;
  const HEADROOM_DB = 5;
  /** Tiefe und Breite samt Maß des gezeichneten Spiegels in px */
  const DISH = { depth: 16, reach: 84 };

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { left: 44, bottom: 52 }));
  const pattern = $derived(gainPattern(gainDbi, beamwidthDeg));
  const x = $derived(scaleLinear([-pattern.halfSpanDeg, pattern.halfSpanDeg], [frame.left, frame.right]));
  const spanDb = $derived(clamp(gainDbi - Math.min(...pattern.points.map((p) => p.gainDbi)), ...SPAN_DB));
  const y = $derived(scaleLinear([gainDbi - spanDb, gainDbi + HEADROOM_DB], [frame.bottom, frame.top]));
  const points = $derived(pattern.points.map((point) => ({ x: point.deg, y: point.gainDbi })));

  const decimals = $derived(beamwidthDeg < 0.2 ? 3 : beamwidthDeg < 5 ? 2 : 1);
  const beamwidth = $derived(formatAngle(beamwidthDeg, decimals));
  /** Breiter als der gezeichnete Bereich: keine Maßlinie */
  const measurable = $derived(beamwidthDeg / 2 < pattern.halfSpanDeg);
  const dishHalf = $derived(frame.compact ? 24 : 34);
  /** Der Spiegel steht oben links; reicht die Keule bis dorthin, unten. */
  const dish = $derived.by(() => {
    const left = frame.left + 22;
    const top = frame.top + dishHalf + 14;
    const covered = pattern.points.some(
      (point) => x(point.deg) < left + DISH.reach && y(point.gainDbi) < top + dishHalf + 6
    );
    return { x: left, y: covered ? frame.bottom - dishHalf - 14 : top };
  });
</script>

<ChartFrame
  description="Richtdiagramm des Spiegels: Gewinn über dem Winkel gegen die Hauptrichtung. In der Mitte {formatFixed(
    gainDbi,
    1
  )} dBi, die Keule ist dort, wo der Gewinn um 3 dB gefallen ist, {beamwidth} breit. Die erste Nebenkeule liegt 17,6 dB unter der Spitze."
  footnote="Gerechnet für eine gleichmäßig ausgeleuchtete Kreisfläche. Echte Spiegel haben schwächere Nebenkeulen und eine etwas breitere Hauptkeule."
>
  <Plot {frame} bind:width>
    <Axis scale={y} side="left" format={(dbi) => formatLocaleNumber(dbi)} title="Gewinn in dBi" />
    <Axis
      scale={x}
      side="bottom"
      format={(deg) => `${formatLocaleNumber(deg, { maxFrac: 4 })}°`}
      title={frame.compact ? 'Winkel' : 'Winkel gegen die Hauptrichtung'}
    />
    <Series {x} {y} lines={[{ id: 'keule', color: SERIES[0], points }]} />
    {#if measurable}
      <Dimension
        from={x(-beamwidthDeg / 2)}
        to={x(beamwidthDeg / 2)}
        at={y(gainDbi - powerRatioToDb(2))}
        label=""
        color="var(--color-ink)"
      />
      <text x={x(0)} y={y(gainDbi - powerRatioToDb(2)) + 16} text-anchor="middle">
        {frame.compact ? beamwidth : `${beamwidth} bei −3 dB`}
      </text>
    {/if}
    <Marks
      items={[{ id: 'spitze', x: x(0), y: y(gainDbi), text: `${formatFixed(gainDbi, 1)} dBi`, color: MARKER, r: 5 }]}
    />
    <g class="dish">
      <path
        d="M{dish.x + DISH.depth} {dish.y - dishHalf}Q{dish.x - DISH.depth} {dish.y} {dish.x + DISH.depth} {dish.y +
          dishHalf}"
      />
      <path
        class="dish__size"
        d="M{dish.x + 26} {dish.y - dishHalf}V{dish.y + dishHalf}M{dish.x + 22} {dish.y - dishHalf}h8M{dish.x +
          22} {dish.y + dishHalf}h8"
      />
      <text x={dish.x + 34} y={dish.y + 4}>{formatDistance(diameterM, 2)}</text>
    </g>
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Gewinn über dem Winkel</caption>
      <thead>
        <tr><th scope="col">Winkel gegen die Hauptrichtung</th><th scope="col">Gewinn</th></tr>
      </thead>
      <tbody>
        {#each pattern.points.filter((_, i) => i >= 360 && i % 30 === 0) as point (point.deg)}
          <tr>
            <th scope="row">{formatAngle(point.deg, decimals)}</th>
            <td>{formatFixed(point.gainDbi, 1)} dBi</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</ChartFrame>

<style>
  .dish path {
    fill: none;
    stroke: var(--color-ink);
    stroke-width: 3;
  }

  .dish .dish__size {
    stroke: var(--color-ink-muted);
    stroke-width: 1;
  }

  text {
    font-size: 12px;
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 3;
    paint-order: stroke;
  }
</style>
