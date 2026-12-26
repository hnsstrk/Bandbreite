<script lang="ts">
  /**
   * Radiohorizont im Geländeschnitt: Die Sichtlinie berührt den Boden im
   * Funkhorizont, beide Antennen enden genau auf ihr.
   */
  import { scaleLinear } from 'd3-scale';
  import {
    Axis,
    Dimension,
    INITIAL_WIDTH,
    MARKER,
    Plot,
    REST,
    measureText,
    plotFrame,
    shortLength,
    shortNumber
  } from '$lib/components/plot';
  import { horizonDistanceKm, K_FACTOR_MIN } from '$lib/data/propagation';
  import { formatFixed } from '$lib/utils/formatting';
  import ChartFrame from './ChartFrame.svelte';
  import TerrainScene, { type Mast } from './TerrainScene.svelte';
  import { NAME_BASELINE, earthDropM, exaggeration, leaderOf, placeGroundNames } from './terrain';

  interface Props {
    height1M: number;
    height2M: number;
    kFactor: number;
  }

  let { height1M, height2M, kFactor }: Props = $props();

  /** Platz über der Sichtlinie für zwei Maßlinien, unter den Füßen für die Namen */
  const DIMENSION_ROWS = 56;
  const GROUND_STRIP = 30;
  const SIDE = 14;
  /** Grundlinie der Antennennamen über der Kilometerachse */
  const MAST_NAME_RISE = 11;
  /** Näher am Funkhorizont fällt die zweite Marke mit ihm zusammen. */
  const MIN_GAP = 12;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { kind: 'scene', left: 60 }));

  const reach = (heightM: number, k: number) => horizonDistanceKm(heightM, k) * 1000;
  const d1M = $derived(reach(height1M, kFactor));
  const d2M = $derived(reach(height2M, kFactor));
  const totalM = $derived(d1M + d2M);

  const x = $derived(scaleLinear([0, totalM], [frame.left + SIDE, frame.right - SIDE]));
  const y = $derived(
    scaleLinear([-Math.max(height1M, height2M), 0], [frame.bottom - GROUND_STRIP, frame.top + DIMENSION_ROWS])
  );
  const ground = (atM: number) => -earthDropM(atM - d1M, kFactor);

  const masts = $derived.by((): [Mast, Mast] => {
    const labelY = frame.bottom - MAST_NAME_RISE;
    return [
      { id: 'a1', atM: 0, heightM: height1M, label: `Antenne 1, ${shortLength(height1M)}`, labelY },
      { id: 'a2', atM: totalM, heightM: height2M, label: `Antenne 2, ${shortLength(height2M)}`, labelY }
    ];
  });

  /** Der Funkhorizont und je Antenne der Horizont ohne Brechung, sofern er daneben sichtbar ist */
  const points = $derived.by(() => {
    const radio = { id: 'funk', x: x(d1M), y: y(0), text: 'Funkhorizont' };
    const optical = [reach(height1M, K_FACTOR_MIN), totalM - reach(height2M, K_FACTOR_MIN)]
      .map((atM, i) => ({
        id: `geometrisch-${i}`,
        x: x(atM),
        y: y(ground(atM)),
        // Beide heißen gleich; der Name steht an der längeren Seite.
        text: i === (d1M >= d2M ? 0 : 1) ? 'geometrischer Horizont' : ''
      }))
      .filter((point) => Math.abs(point.x - radio.x) >= MIN_GAP);
    return [radio, ...optical];
  });

  /** Beide Namen stehen im Boden, unter ihrem Punkt und frei voneinander. */
  const names = $derived.by(() => {
    const named = points
      .filter((point) => point.text)
      .map((point) => ({ ...point, width: measureText(point.text, 12, 500) }));
    const nameTop = frame.bottom - MAST_NAME_RISE - NAME_BASELINE;
    const boxes = placeGroundNames(named, {
      surfaceY: (px) => y(ground(x.invert(px))),
      left: frame.left,
      right: frame.right,
      bottom: nameTop,
      obstacles: masts.map(({ atM }) => ({ x0: x(atM) - 1, x1: x(atM) + 1, y0: frame.top, y1: frame.bottom }))
    });
    return named.flatMap((point, i) => {
      const box = boxes[i];
      return box ? [{ ...point, box }] : [];
    });
  });
</script>

<ChartFrame
  description="Geländeschnitt über {formatFixed(
    totalM / 1000,
    1
  )} km: Die Sichtlinie verläuft von der ersten Antenne gerade zur zweiten und berührt den gekrümmten Boden {formatFixed(
    d1M / 1000,
    1
  )} km nach der ersten Antenne."
  footnote="Höhen {shortNumber(exaggeration(x, y), 2)}-fach überhöht. Die Erde ist mit dem {formatFixed(
    kFactor,
    2
  )}-fachen Radius gezeichnet, deshalb ist der gebrochene Funkstrahl hier eine Gerade. Null der Höhenachse ist die Sichtlinie."
>
  <Plot {frame} bind:width>
    <TerrainScene {x} {y} {ground} {masts} />
    <Axis scale={y} side="left" format={shortNumber} title="Höhe (m)" grid={false} />
    <Axis scale={x} side="bottom" format={(meters) => shortNumber(meters / 1000)} title="km" grid={false} />
    <Dimension from={x(0)} to={x(d1M)} at={y(0) - 38} label="{formatFixed(d1M / 1000, 1)} km" />
    <Dimension from={x(d1M)} to={x(totalM)} at={y(0) - 16} label="{formatFixed(d2M / 1000, 1)} km" />
    {#each names as { id, x: px, y: py, box, text } (id)}
      <line x1={px} x2={px} y1={py} y2={leaderOf({ x: px, y: py }, box).y1} />
      <text x={box.x0} y={box.y0 + NAME_BASELINE}>{text}</text>
    {/each}
    {#each points.slice(1) as point (point.id)}
      <circle cx={point.x} cy={point.y} r="4" fill="var(--color-surface)" stroke={REST} stroke-width="2" />
    {/each}
    <circle cx={x(d1M)} cy={y(0)} r="5" fill={MARKER} stroke="var(--color-surface)" />
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Horizont beider Antennen</caption>
      <thead>
        <tr>
          <th scope="col">Standort</th><th scope="col">Höhe</th><th scope="col">Funkhorizont</th>
          <th scope="col">geometrischer Horizont</th>
        </tr>
      </thead>
      <tbody>
        {#each [height1M, height2M] as heightM, i (i)}
          <tr>
            <th scope="row">Antenne {i + 1}</th>
            <td>{shortLength(heightM)}</td>
            <td>{formatFixed(reach(heightM, kFactor) / 1000, 1)} km</td>
            <td>{formatFixed(reach(heightM, K_FACTOR_MIN) / 1000, 1)} km</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</ChartFrame>

<style>
  line {
    stroke: var(--color-line-strong);
  }

  text {
    font-weight: 500;
    fill: var(--color-ink);
    stroke: var(--color-sunken);
    stroke-width: 3;
    paint-order: stroke;
  }
</style>
