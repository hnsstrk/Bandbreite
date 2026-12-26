<script lang="ts">
  /** Kritische Frequenzen und MUF über 24 Stunden mit verschiebbarer Stunde. */
  import { scaleLinear } from 'd3-scale';
  import {
    Axis,
    Cursor,
    INITIAL_WIDTH,
    Plot,
    REST,
    SERIES,
    Series,
    measureText,
    plotFrame,
    shortNumber
  } from '$lib/components/plot';
  import { COMPACT_BELOW } from '$lib/components/plot/frame.svelte';
  import { SUNRISE_HOUR, SUNSET_HOUR, layerCriticalFrequencyMHz, mufMHz } from './IonosphereDayNightModel';
  import { clockLabel } from './dayNightFormat';

  interface Props {
    hourOfDay: number;
    distanceKm: number;
    height: number;
  }

  let { hourOfDay = $bindable(), distanceKm, height }: Props = $props();

  /** Stützstellen: alle 15 Minuten */
  const HOURS = Array.from({ length: 97 }, (_, i) => i / 4);

  let width = $state(INITIAL_WIDTH / 2);

  const mufName = $derived(width < COMPACT_BELOW ? 'MUF' : `MUF über ${shortNumber(distanceKm, 4)} km`);
  /** Die Namen stehen rechts neben den Kurvenenden. */
  const nameWidth = $derived(Math.max(...[mufName, 'F2 senkrecht'].map((name) => measureText(name, 12, 600))));
  const frame = $derived(plotFrame(width, { height, top: 62, bottom: 50, right: nameWidth + 12 }));
  const hours = $derived(scaleLinear([0, 24], [frame.left, frame.right]));
  const megahertz = $derived(
    scaleLinear([0, Math.ceil((mufMHz(12, distanceKm) * 1.08) / 5) * 5], [frame.bottom, frame.top])
  );
  const lines = $derived([
    {
      id: 'muf',
      label: mufName,
      color: SERIES[0],
      points: HOURS.map((hour) => ({ x: hour, y: mufMHz(hour, distanceKm) }))
    },
    {
      id: 'fof2',
      label: 'F2 senkrecht',
      color: SERIES[1],
      points: HOURS.map((hour) => ({ x: hour, y: layerCriticalFrequencyMHz('f2-layer', hour) }))
    },
    {
      id: 'foe',
      label: 'E senkrecht',
      color: REST,
      points: HOURS.map((hour) => ({ x: hour, y: layerCriticalFrequencyMHz('e-layer', hour) }))
    }
  ]);
</script>

<Plot {frame} bind:width>
  {#each [[0, SUNRISE_HOUR], [SUNSET_HOUR, 24]] as [from, to] (from)}
    <rect
      x={hours(from)}
      y={frame.top}
      width={hours(to) - hours(from)}
      height={frame.bottom - frame.top}
      class="night"
    />
  {/each}
  <Axis scale={megahertz} side="left" title="Frequenz (MHz)" format={shortNumber} />
  <Axis
    scale={hours}
    side="bottom"
    title="Ortszeit"
    values={[0, 6, 12, 18, 24]}
    format={(h) => `${h} Uhr`}
    grid={false}
  />
  <Series x={hours} y={megahertz} {lines} />
  <Cursor
    scale={hours}
    bind:value={hourOfDay}
    label="Ortszeit"
    format={clockLabel}
    snap={(h) => Math.round(h * 4) / 4}
  />
</Plot>

<style>
  .night {
    fill: var(--color-elevated);
  }
</style>
