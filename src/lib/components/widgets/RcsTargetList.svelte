<script lang="ts">
  /**
   * Referenzziele als wählbare Zeilen: links der Radarquerschnitt als Punkt mit
   * Spanne auf logarithmischer Achse, rechts die Reichweite als Balken ab null.
   */
  import { scaleLinear, scaleLog } from 'd3-scale';
  import { Axis, INITIAL_WIDTH, Plot, REST, SERIES, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber } from '$lib/utils/formatting';
  import {
    RCS_OBJECTS,
    RCS_SCALE_MAX_M2,
    RCS_SCALE_MIN_M2,
    formatPowerOfTen,
    formatSquareMeters,
    rcsToDbsm,
    relativeRadarRange
  } from './RcsComparisonModel';
  import SceneLabel from './SceneLabel.svelte';

  interface Props {
    /** Kennung des gewählten Ziels, `null` bei freiem Reglerwert */
    selectedId: string | null;
    /** Bezug der Reichweite (100 %) */
    referenceId: string;
    onselect: (id: string) => void;
  }

  let { selectedId, referenceId, onselect }: Props = $props();

  const TOP = 48;
  const BOTTOM = 30;
  const BAR = 12;
  /** Unter dieser Breite steht der Name über seiner Zeile. */
  const NAMES_BESIDE = 520;
  const NAME_WIDTH = 160;
  const VALUE_WIDTH = 48;
  /** Anteil der Punktachse an der Breite neben den Namen */
  const DOT_SHARE = 0.58;

  let width = $state(INITIAL_WIDTH);
  const beside = $derived(width >= NAMES_BESIDE);
  const rowHeight = $derived(beside ? 25 : 38);
  const left = $derived(beside ? NAME_WIDTH : 30);
  /** Grenze zwischen Punkten und Balken */
  const split = $derived(left + (width - left) * DOT_SHARE);
  const frame = $derived(
    plotFrame(width, {
      height: TOP + rowHeight * RCS_OBJECTS.length + BOTTOM,
      left,
      right: width - split,
      top: TOP,
      bottom: BOTTOM
    })
  );
  const x = $derived(scaleLog([RCS_SCALE_MIN_M2, RCS_SCALE_MAX_M2], [left + 6, split]));
  const level = $derived(scaleLinear([rcsToDbsm(RCS_SCALE_MIN_M2), rcsToDbsm(RCS_SCALE_MAX_M2)], [left + 6, split]));
  const barStart = $derived(split + 24);
  const referenceM2 = $derived(RCS_OBJECTS.find((entry) => entry.id === referenceId)?.rcsM2 ?? 1);
  const bar = $derived(
    scaleLinear([0, relativeRadarRange(RCS_SCALE_MAX_M2, referenceM2)], [0, width - VALUE_WIDTH - barStart])
  );
  const factor = (value: number) => `× ${formatLocaleNumber(Number(value.toPrecision(2)), { maxFrac: 3 })}`;

  function handleKeydown(event: KeyboardEvent) {
    const last = RCS_OBJECTS.length - 1;
    const index = RCS_OBJECTS.findIndex((entry) => entry.id === selectedId);
    let next: number;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = Math.min(last, index + 1);
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = Math.max(0, index - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;
    event.preventDefault();
    event.stopPropagation();
    onselect(RCS_OBJECTS[next].id);
  }
</script>

<div role="listbox" aria-label="Ziel auswählen" tabindex="0" onkeydown={handleKeydown}>
  <!-- `presentation`: Die Grafik ist die Auswahlliste selbst, kein Bild. -->
  <Plot {frame} bind:width role="presentation">
    {#each RCS_OBJECTS as entry, i (entry.id)}
      {@const active = entry.id === selectedId}
      <rect x="0" y={TOP + i * rowHeight} {width} height={rowHeight} class="stripe" class:stripe--active={active} />
    {/each}
    <Axis
      scale={level}
      side="top"
      values={[-40, -20, 0, 20, 40]}
      format={(v) => formatLocaleNumber(v)}
      grid={false}
      title="dBsm"
    />
    <Axis
      scale={x}
      side="bottom"
      values={[1e-4, 1e-2, 1, 1e2, 1e4]}
      format={(v) => (v === 1 ? '1' : formatPowerOfTen(v))}
      title="m²"
    />
    <SceneLabel x={barStart} y={TOP - 10} tone="strong">Reichweite</SceneLabel>
    {#each RCS_OBJECTS as entry, i (entry.id)}
      {@const top = TOP + i * rowHeight}
      {@const y = beside ? top + rowHeight / 2 : top + rowHeight - 11}
      {@const active = entry.id === selectedId}
      {@const reach = relativeRadarRange(entry.rcsM2, referenceM2)}
      {@const color = active ? SERIES[0] : REST}
      <g
        class="row"
        role="option"
        aria-selected={active}
        tabindex="-1"
        aria-label="{entry.nameDE}: {formatSquareMeters(entry.rcsM2)}"
        onclick={() => onselect(entry.id)}
        onkeydown={handleKeydown}
      >
        <rect x="0" y={top} {width} height={rowHeight} class="hit" />
        <SceneLabel
          x={beside ? NAME_WIDTH - 12 : 4}
          y={beside ? y + 4 : top + 13}
          anchor={beside ? 'end' : 'start'}
          tone={active ? 'strong' : 'plain'}>{entry.nameDE}</SceneLabel
        >
        {#if entry.rcsRangeM2}
          <line
            x1={x(entry.rcsRangeM2[0])}
            x2={x(entry.rcsRangeM2[1])}
            y1={y}
            y2={y}
            stroke={color}
            stroke-width="6"
            opacity="0.4"
          />
        {/if}
        <circle cx={x(entry.rcsM2)} cy={y} r="5" fill={color} class="dot" />
        <rect x={barStart} y={y - BAR / 2} width={Math.max(1, bar(reach))} height={BAR} fill={color} />
        <SceneLabel x={barStart + bar(reach) + 5} y={y + 4} tone={active ? 'strong' : 'plain'}
          >{factor(reach)}</SceneLabel
        >
      </g>
    {/each}
  </Plot>
</div>

<style>
  .row {
    cursor: pointer;
  }

  .hit,
  .stripe {
    fill: transparent;
  }

  .stripe--active {
    fill: var(--color-brand-soft);
  }

  .row:hover .hit {
    fill: var(--color-hover);
    opacity: 0.5;
  }

  .dot {
    stroke: var(--color-surface);
  }
</style>
