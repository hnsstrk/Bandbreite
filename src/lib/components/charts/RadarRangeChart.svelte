<script lang="ts">
  /**
   * Maximale Radarreichweite über der Sendeleistung, beide Achsen
   * logarithmisch: Die vierte Wurzel wird zur Geraden mit Steigung 1/4. Blau die
   * Gerade des eingestellten Ziels, grau feste Vergleichsziele.
   *
   * Zeichnet nur das Diagramm. Rahmen (`ChartFrame`/`WidgetFrame` mit
   * `interactive`), Beschreibung und Wertetabelle gehören zum Aufrufer.
   */
  import { scaleLog } from 'd3-scale';
  import {
    Axis,
    Cursor,
    Dimension,
    INITIAL_WIDTH,
    Marks,
    Plot,
    REST,
    SERIES,
    Series,
    measureText,
    plotFrame,
    shortLength,
    shortPower
  } from '$lib/components/plot';
  import SceneLabel from '$lib/components/widgets/SceneLabel.svelte';
  import { formatSquareMeters } from '$lib/components/widgets/RcsComparisonModel';
  import {
    COMPARISON_RCS_M2,
    DOUBLING_POWER_FACTOR,
    TRIANGLE_OFFSET,
    rangeDomain,
    slopeTriangle,
    type RangeAt
  } from './radarRangeData';

  interface Props {
    /** Sendeleistung in W; der Zeiger im Diagramm verstellt sie. */
    txPowerW: number;
    /** Eingestellter Radarquerschnitt in m² */
    rcsM2: number;
    /** Reichweite in m; Gewinn, Frequenz, Verluste und Empfindlichkeit stecken darin. */
    rangeAt: RangeAt;
    /** Bereich der Leistungsachse in W */
    powerRange: readonly [min: number, max: number];
    height?: number;
    /** Ohne Rückruf zeigt der Zeiger nur an. */
    onpowerchange?: (watts: number) => void;
  }

  let { txPowerW, rcsM2, rangeAt, powerRange, height = 380, onpowerchange }: Props = $props();

  /** Näher liegende Vergleichsziele (in Dekaden) fallen mit der eigenen Geraden zusammen. */
  const SAME_LINE_DECADES = 0.02;
  const EDGE_PX = 60;
  /** Platz zwischen Dreieck und Zeiger für „×2“ */
  const TRIANGLE_GAP_PX = 36;
  const MIN_TRIANGLE_PX = 40;
  const MIN_LEFT = 72;
  /** Teilstriche und Luft zwischen Achse und Zahl */
  const TICK_SPACE = 22;

  let width = $state(INITIAL_WIDTH);
  const domain = $derived(rangeDomain(rangeAt, powerRange, [...COMPARISON_RCS_M2, rcsM2]));
  /** Bei sehr großen Reichweiten sind die Zahlen der Achse breiter als der übliche Rand. */
  const left = $derived(
    Math.max(
      MIN_LEFT,
      ...scaleLog(domain, [0, 1])
        .ticks()
        .map((m) => measureText(shortLength(m), 12, 600) + TICK_SPACE)
    )
  );
  const frame = $derived(plotFrame(width, { height, left, right: 84, top: 30, bottom: 52 }));
  const compared = $derived(COMPARISON_RCS_M2.filter((rcs) => Math.abs(Math.log10(rcs / rcsM2)) > SAME_LINE_DECADES));
  const x = $derived(scaleLog([...powerRange], [frame.left, frame.right]));
  const y = $derived(scaleLog(domain, [frame.bottom, frame.top]));
  const line = (rcs: number, color: string) => ({
    id: String(rcs),
    color,
    label: formatSquareMeters(rcs),
    points: powerRange.map((watts) => ({ x: watts, y: rangeAt(watts, rcs) }))
  });
  const lines = $derived([...compared.map((rcs) => line(rcs, REST)), line(rcsM2, SERIES[0])]);
  const rangeM = $derived(rangeAt(txPowerW, rcsM2));
  /** Am rechten Rand stehen die Namen der Geraden; der Wert steht auch in der Anzeige darüber. */
  const pointText = $derived(x(txPowerW) > frame.right - EDGE_PX ? '' : shortLength(rangeM));
  /** Leistungsfaktor, der auf der Achse so viele Pixel breit ist */
  const factorFor = (px: number) => x.invert(frame.left + px) / x.invert(frame.left);
  /** Auf einer schmalen Achse über viele Dekaden wäre das Dreieck kleiner als seine Schrift. */
  const slope = $derived(
    factorFor(MIN_TRIANGLE_PX) > DOUBLING_POWER_FACTOR
      ? null
      : slopeTriangle(txPowerW, powerRange, Math.max(TRIANGLE_OFFSET, factorFor(TRIANGLE_GAP_PX)))
  );
</script>

<Plot {frame} bind:width>
  <Axis scale={x} side="bottom" format={shortPower} title={frame.compact ? 'Leistung' : 'Sendeleistung'} />
  <Axis scale={y} side="left" format={shortLength} title="Reichweite" />
  <Series {x} {y} {lines} />
  {#if slope}
    {@const [low, high] = slope.map((watts) => y(rangeAt(watts, rcsM2)))}
    <Dimension from={x(slope[0])} to={x(slope[1])} at={low} label="" />
    <!-- Unter der Maßlinie: Darüber läuft die Gerade durch den Text. Dicht über der Achse steht er im weiten Ende. -->
    {#if low + 20 < frame.bottom}
      <SceneLabel x={(x(slope[0]) + x(slope[1])) / 2} y={low + 16} anchor="middle">×16</SceneLabel>
    {:else}
      <SceneLabel x={x(slope[1]) - 6} y={low - 4} anchor="end">×16</SceneLabel>
    {/if}
    <Dimension axis="y" from={low} to={high} at={x(slope[1])} label="×2" />
  {/if}
  <Cursor
    scale={x}
    value={txPowerW}
    onchange={onpowerchange}
    readonly={!onpowerchange}
    label="Sendeleistung"
    format={shortPower}
  />
  <Marks items={[{ id: 'punkt', x: x(txPowerW), y: y(rangeM), text: pointText, color: SERIES[0], r: 5 }]} />
</Plot>
