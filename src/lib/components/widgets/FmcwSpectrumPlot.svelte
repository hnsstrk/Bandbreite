<script lang="ts">
  /** Spektrum der Differenzfrequenz: eine Linie, oben in Hertz, unten in Metern. */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Cursor, INITIAL_WIDTH, Plot, SERIES, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber, formatNumber } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';

  interface Props {
    rangeM: number;
    minRangeM: number;
    maxRangeM: number;
    /** Beat-Frequenz in Hz zu einer Entfernung in m */
    beatAt: (meters: number) => number;
    onchange: (meters: number) => void;
  }

  let { rangeM, minRangeM, maxRangeM, beatAt, onchange }: Props = $props();

  const HERTZ_PER_MHZ = 1e6;
  const STEM_TOP = 26;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 250, left: 14, right: 20, top: 74, bottom: 50 }));
  const x = $derived(scaleLinear([0, maxRangeM], [frame.left, frame.right]));
  const megahertz = $derived(scaleLinear([0, beatAt(maxRangeM) / HERTZ_PER_MHZ], [frame.left, frame.right]));
</script>

<Plot {frame} bind:width>
  <SceneLabel x={0} y={14} tone="title">Spektrum der Differenz</SceneLabel>
  <Axis scale={x} side="bottom" format={(v) => formatLocaleNumber(v)} title="Entfernung (m)" />
  <Axis
    scale={megahertz}
    side="top"
    format={(v) => formatLocaleNumber(v, { maxFrac: 2 })}
    title="Beat-Frequenz (MHz)"
    grid={false}
  />
  <Cursor
    scale={x}
    value={rangeM}
    onchange={(meters) => onchange(Math.max(minRangeM, meters))}
    label="Zielentfernung"
    format={(v) => `${formatNumber(v, 0)} m`}
    snap={(v) => Math.round(v)}
  />
  <line x1={x(rangeM)} x2={x(rangeM)} y1={frame.bottom} y2={frame.top + STEM_TOP} stroke={SERIES[2]} stroke-width="4" />
</Plot>

<style>
  line {
    pointer-events: none;
  }
</style>
