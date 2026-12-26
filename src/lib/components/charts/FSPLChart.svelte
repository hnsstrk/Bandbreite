<script lang="ts">
  /**
   * Freiraumdämpfung über der Distanz: Vergleichskurven als Blaustufen, die
   * eingestellte Frequenz und Distanz in Orange. Kurven in `fsplChartData.ts`.
   */
  import { scaleLinear, scaleLog } from 'd3-scale';
  import {
    Axis,
    Cursor,
    INITIAL_WIDTH,
    MARKER,
    Marks,
    Plot,
    Series,
    Tooltip,
    plotFrame,
    shortFrequency,
    shortLength
  } from '$lib/components/plot';
  import { calculateFSPL } from '$lib/utils/calculations';
  import { formatDistance, formatFrequency, formatLocaleNumber, formatPowerDb } from '$lib/utils/formatting';
  import ChartFrame from './ChartFrame.svelte';
  import {
    FSPL_SERIES,
    MAX_DISTANCE_M,
    MAX_FSPL_DB,
    MIN_DISTANCE_M,
    MIN_FSPL_DB,
    PRESET_MATCH_TOLERANCE,
    generateFsplCurve
  } from './fsplChartData';

  interface Props {
    frequencyHz: number;
    distanceM: number;
    fsplDb: number | null;
    showMultipleFrequencies?: boolean;
    /** Macht den Arbeitspunkt verschiebbar */
    ondistancechange?: (meters: number) => void;
  }

  let { frequencyHz, distanceM, fsplDb, showMultipleFrequencies = true, ondistancechange }: Props = $props();

  /** Stützstellen der Wertetabelle */
  const TABLE_DISTANCES = [1, 10, 100, 1000, 10000, 100000] as const;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { right: 80 }));
  const x = $derived(scaleLog([MIN_DISTANCE_M, MAX_DISTANCE_M], [frame.left, frame.right]));
  /** Mehr Dämpfung liegt tiefer: Das Signal fällt mit der Distanz. */
  const y = $derived(scaleLinear([MIN_FSPL_DB, MAX_FSPL_DB], [frame.top, frame.bottom]));

  /** Vergleichskurven ohne die, die der eingestellten Frequenz entspricht */
  const shown = $derived(
    [
      ...(showMultipleFrequencies
        ? FSPL_SERIES.filter(({ hz }) => Math.abs(hz - frequencyHz) / frequencyHz >= PRESET_MATCH_TOLERANCE)
        : []),
      ...(frequencyHz > 0 ? [{ hz: frequencyHz, label: shortFrequency(frequencyHz), color: MARKER }] : [])
    ].sort((a, b) => a.hz - b.hz)
  );
  const lines = $derived(
    shown.map(({ hz, label, color }) => ({
      id: String(hz),
      label,
      color,
      points: generateFsplCurve(hz).map((point) => ({ x: point.distance, y: point.fspl }))
    }))
  );

  const marks = $derived(
    fsplDb !== null && fsplDb >= MIN_FSPL_DB && fsplDb <= MAX_FSPL_DB && x(distanceM) <= frame.right
      ? [{ id: 'aktuell', x: x(distanceM), y: y(fsplDb), text: formatPowerDb(fsplDb), color: MARKER, r: 5 }]
      : []
  );

  let hovered = $state<{ x: number; y: number } | null>(null);
  const hoverText = $derived.by(() => {
    if (!hovered) return null;
    const meters = x.invert(hovered.x);
    return {
      title: shortLength(meters),
      lines: shown.map(({ hz, label }) => `${label}: ${formatPowerDb(calculateFSPL(meters, hz))}`)
    };
  });
</script>

<ChartFrame
  description="Freiraumdämpfung in Dezibel über der Distanz, logarithmische Distanzachse von 1 Meter bis 100 Kilometer"
  interactive={Boolean(ondistancechange)}
>
  <Plot {frame} bind:width onhover={(point) => (hovered = point)}>
    <Axis scale={x} side="bottom" format={shortLength} title="Distanz" />
    <Axis scale={y} side="left" format={(db) => formatLocaleNumber(db)} title="Freiraumdämpfung in dB" />
    <Series {x} {y} {lines} />
    <Cursor
      scale={x}
      value={distanceM}
      label="Distanz"
      format={shortLength}
      readonly={!ondistancechange}
      onchange={ondistancechange}
    />
    <Marks items={marks} />
    {#if hovered && hoverText}<Tooltip {...hovered} {...hoverText} guide />{/if}
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Freiraumdämpfung bei {formatFrequency(frequencyHz)}</caption>
      <thead>
        <tr>
          <th scope="col">Distanz</th>
          <th scope="col">Freiraumdämpfung</th>
        </tr>
      </thead>
      <tbody>
        {#each TABLE_DISTANCES as distance (distance)}
          <tr>
            <th scope="row">{formatDistance(distance, 0)}</th>
            <td>{frequencyHz > 0 ? formatPowerDb(calculateFSPL(distance, frequencyHz)) : '—'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</ChartFrame>
