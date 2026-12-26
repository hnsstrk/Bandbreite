<script lang="ts">
  /**
   * Modus-S-Rahmen maßstäblich: Preambel und Bitfelder. Mit `lens` darunter
   * eine Lupe auf die Preambel und die ersten fünf Bit.
   */
  import { scaleLinear } from 'd3-scale';
  import { Axis, INITIAL_WIDTH, Plot, SERIES, measureText, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath } from './shapes';
  import { MODE_S_BIT_US, MODE_S_DATA_BLOCK_START_US } from './SsrModel';
  import {
    MODE_S_PULSE_WIDTH_US,
    fieldTiming,
    frameDurationUs,
    ppmPulseOffsetUs,
    preamblePulses,
    totalFieldBits,
    type ModeSField
  } from './ModeSFrameModel';

  interface Props {
    fields: readonly ModeSField[];
    title: string;
    /** Hervorgehobenes Feld */
    selectedId?: string;
    /** Bitmuster der Lupe; leer: keine Lupe */
    lensBits?: readonly (0 | 1)[];
  }

  let { fields, title, selectedId, lensBits = [] }: Props = $props();

  const BAR_TOP = 58;
  const BAR_HEIGHT = 44;
  const BAR_BOTTOM = BAR_TOP + BAR_HEIGHT;
  const LENS_TOP = 236;
  const LENS_BOTTOM = 296;
  const HEIGHT = 384;
  const HEIGHT_WITHOUT_LENS = 226;

  let width = $state(INITIAL_WIDTH);
  const lens = $derived(lensBits.length > 0);
  const frame = $derived(
    plotFrame(width, {
      height: lens ? HEIGHT : HEIGHT_WITHOUT_LENS,
      left: 12,
      right: 16,
      top: BAR_TOP,
      bottom: lens ? HEIGHT - LENS_BOTTOM : HEIGHT_WITHOUT_LENS - BAR_BOTTOM
    })
  );
  const bits = $derived(totalFieldBits(fields));
  const x = $derived(scaleLinear([0, frameDurationUs(bits)], [frame.left, frame.right]));
  const lensEnd = $derived(MODE_S_DATA_BLOCK_START_US + lensBits.length * MODE_S_BIT_US);
  const lensX = $derived(scaleLinear([0, lensEnd], [frame.left, frame.right]));

  const cells = $derived(
    fields.map((field, index) => {
      const { startUs, durationUs } = fieldTiming(field);
      const [from, to] = [x(startUs), x(startUs + durationUs)];
      return {
        field,
        from,
        to,
        middle: (from + to) / 2,
        inside: to - from >= measureText(field.label, 12, 600) + 6,
        /** Schmale Nachbarfelder: Der erste Name rückt nach links, der zweite nach rechts. */
        anchor: index === 0 ? ('end' as const) : ('start' as const)
      };
    })
  );
  /** Erstes Bit jedes Feldes und das letzte des Rahmens, soweit Platz ist */
  const bitNumbers = $derived.by(() => {
    const all = [
      ...cells.map(({ field, from }) => ({ bit: field.startBit, at: from })),
      { bit: bits, at: x(frameDurationUs(bits)) }
    ];
    let last = -Infinity;
    return all.filter(({ at }) => {
      const fits = at - last >= 24;
      if (fits) last = at;
      return fits;
    });
  });
  const microseconds = (value: number) => formatLocaleNumber(value, { maxFrac: 1 });
</script>

<Plot {frame} bind:width aria-hidden="true">
  <SceneLabel x={0} y={14} tone="title">{title}</SceneLabel>
  <SceneLabel x={frame.left} y={BAR_TOP - 8} tone="quiet">Bit</SceneLabel>
  {#if lens}
    <path
      d="{linePath([
        [x(0), BAR_BOTTOM + 2],
        [lensX(0), LENS_TOP - 34]
      ])}{linePath([
        [x(lensEnd), BAR_BOTTOM + 2],
        [lensX(lensEnd), LENS_TOP - 34]
      ])}"
      class="ray"
    />
  {/if}
  {#each bitNumbers as { bit, at } (bit)}
    <SceneLabel x={at} y={BAR_TOP - 8} anchor={bit === bits ? 'end' : 'start'} tone="quiet">{bit}</SceneLabel>
  {/each}
  {#each preamblePulses() as pulse (pulse.startUs)}
    <rect
      x={x(pulse.startUs)}
      y={BAR_TOP}
      width={Math.max(1.5, x(pulse.widthUs) - x(0))}
      height={BAR_HEIGHT}
      fill="var(--color-ink)"
    />
  {/each}
  {#each cells as { field, from, to, middle, inside, anchor } (field.id)}
    <rect
      x={from}
      y={BAR_TOP}
      width={to - from}
      height={BAR_HEIGHT}
      class="field"
      class:field--selected={field.id === selectedId}
    />
    {#if inside}
      <text
        x={middle}
        y={BAR_TOP + 19}
        text-anchor="middle"
        class="name"
        class:name--selected={field.id === selectedId}
      >
        {field.label}
      </text>
      <text
        x={middle}
        y={BAR_TOP + 35}
        text-anchor="middle"
        class="count"
        class:name--selected={field.id === selectedId}
      >
        {to - from > 48 ? `${field.bits} Bit` : field.bits}
      </text>
    {:else}
      <SceneLabel x={middle + (anchor === 'end' ? 5 : -3)} y={BAR_BOTTOM + 14} {anchor} tone="strong"
        >{field.label}</SceneLabel
      >
    {/if}
  {/each}
  {#if !lens}
    <Axis scale={x} side="bottom" at={BAR_BOTTOM + 22} format={microseconds} title="Zeit (µs)" grid={false} />
  {/if}

  {#if lens}
    <SceneLabel x={lensX(0)} y={LENS_TOP - 16} tone="strong">Preambel (Zeit in µs)</SceneLabel>
    <SceneLabel x={lensX(MODE_S_DATA_BLOCK_START_US)} y={LENS_TOP - 16} tone="strong">
      {width < 900 ? 'Bit 1 bis 5' : 'Bit 1 bis 5: vordere Hälfte = 1, hintere Hälfte = 0'}
    </SceneLabel>
    {#each preamblePulses() as pulse (pulse.startUs)}
      <rect
        x={lensX(pulse.startUs)}
        y={LENS_TOP}
        width={lensX(pulse.widthUs) - lensX(0)}
        height={LENS_BOTTOM - LENS_TOP}
        fill="var(--color-ink)"
      />
    {/each}
    {#each lensBits as bit, i (i)}
      {@const start = MODE_S_DATA_BLOCK_START_US + i * MODE_S_BIT_US}
      <line
        x1={lensX(start + MODE_S_BIT_US / 2)}
        x2={lensX(start + MODE_S_BIT_US / 2)}
        y1={LENS_TOP}
        y2={LENS_BOTTOM}
        class="half"
      />
      <rect
        x={lensX(start + ppmPulseOffsetUs(bit))}
        y={LENS_TOP}
        width={lensX(MODE_S_PULSE_WIDTH_US) - lensX(0)}
        height={LENS_BOTTOM - LENS_TOP}
        fill={SERIES[0]}
      />
      <rect
        x={lensX(start)}
        y={LENS_TOP}
        width={lensX(MODE_S_BIT_US) - lensX(0)}
        height={LENS_BOTTOM - LENS_TOP}
        class="cell"
      />
      <SceneLabel x={lensX(start + MODE_S_BIT_US / 2)} y={LENS_BOTTOM + 44} anchor="middle" tone="title"
        >{bit}</SceneLabel
      >
    {/each}
    <SceneLabel x={lensX(0)} y={LENS_BOTTOM + 44}
      >{frame.compact ? 'vier Impulse' : 'vier Impulse kündigen den Rahmen an'}</SceneLabel
    >
    <Axis
      scale={lensX}
      side="bottom"
      values={[...preamblePulses().map((pulse) => pulse.startUs), MODE_S_DATA_BLOCK_START_US, lensEnd]}
      format={microseconds}
      grid={false}
      at={LENS_BOTTOM}
    />
  {/if}
</Plot>

<style>
  .field {
    fill: var(--color-band);
    stroke: var(--color-line-strong);
  }

  .field--selected {
    fill: var(--color-series-1-solid);
  }

  .name {
    font-weight: 600;
    fill: var(--color-ink);
  }

  .count {
    fill: var(--color-ink);
  }

  .name--selected {
    fill: var(--color-on-solid);
  }

  .ray {
    fill: none;
    stroke: var(--color-line-strong);
    stroke-dasharray: 4 4;
  }

  .cell {
    fill: none;
    stroke: var(--color-line-strong);
  }

  .half {
    stroke: var(--color-line);
  }
</style>
