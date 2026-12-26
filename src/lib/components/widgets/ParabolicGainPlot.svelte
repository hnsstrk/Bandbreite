<script lang="ts">
  /** Gewinn über der Frequenz für halben, eingestellten und doppelten Durchmesser. */
  import { scaleLinear, scaleLog } from 'd3-scale';
  import {
    Axis,
    Cursor,
    FrequencyAxis,
    INITIAL_WIDTH,
    Marks,
    Plot,
    SERIES,
    Series,
    plotFrame,
    shortFrequency,
    shortLength
  } from '$lib/components/plot';
  import { formatLocaleNumber, formatNumber } from '$lib/utils/formatting';

  interface Props {
    diameterM: number;
    frequencyHz: number;
    gainAt: (diameterM: number, frequencyHz: number) => number;
    min: number;
    max: number;
    onchange: (hz: number) => void;
  }

  let { diameterM, frequencyHz, gainAt, min, max, onchange }: Props = $props();

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 340, left: 44, right: 96, top: 26, bottom: 52 }));
  const x = $derived(scaleLog([min, max], [frame.left, frame.right]));
  /** Unter einer Wellenlänge Durchmesser gilt die Formel nicht; darum beginnt die Achse bei 0 dBi. */
  const y = $derived(
    scaleLinear([0, Math.ceil((gainAt(2 * diameterM, max) + 3) / 10) * 10], [frame.bottom, frame.top])
  );
  /** Frequenz, bei der die Gerade 0 dBi schneidet: 20 dB je Dekade */
  const start = (d: number) => Math.min(max, Math.max(min, max * 10 ** (-gainAt(d, max) / 20)));
  const lines = $derived(
    [2, 1, 0.5].map((factor, i) => {
      const d = diameterM * factor;
      return {
        id: `d${factor}`,
        color: SERIES[factor === 1 ? 0 : i === 0 ? 1 : 2],
        label: shortLength(d),
        points: [start(d), max].map((hz) => ({ x: hz, y: gainAt(d, hz) }))
      };
    })
  );
  const gain = $derived(gainAt(diameterM, frequencyHz));
</script>

<Plot {frame} bind:width>
  <FrequencyAxis scale={x} />
  <Axis scale={y} side="left" format={(v) => formatLocaleNumber(v)} title="Gewinn (dBi)" />
  <Series {x} {y} {lines} />
  <Cursor
    scale={x}
    value={frequencyHz}
    {onchange}
    label="Frequenz"
    format={shortFrequency}
    snap={(hz) => Number(hz.toPrecision(2))}
  />
  {#if gain > 0}
    <Marks
      items={[{ id: 'punkt', x: x(frequencyHz), y: y(gain), text: `${formatNumber(gain, 1)} dBi`, color: SERIES[0] }]}
    />
  {/if}
</Plot>
