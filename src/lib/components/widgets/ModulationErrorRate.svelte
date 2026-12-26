<script lang="ts">
  /** Fehlerkurve des Modulationslabors: Bitfehlerrate über dem Störabstand, der Arbeitspunkt ist ziehbar. */
  import { scaleLinear, scaleLog } from 'd3-scale';
  import { Axis, Cursor, INITIAL_WIDTH, Plot, SERIES, Series, Threshold, plotFrame } from '$lib/components/plot';
  import { formatFixed, formatLocaleNumber } from '$lib/utils/formatting';
  import { REFERENCE_BER } from '$lib/utils/modulationMath';
  import { labBitErrorRate, type LabKind } from './ModulationLabModel';

  interface Props {
    kind: LabKind;
    snrDb: number;
    range: readonly [number, number];
    step: number;
  }

  let { kind, snrDb = $bindable(), range, step }: Props = $props();

  const HEIGHT = 340;
  const FLOOR = 1e-8;
  const SAMPLES = 161;
  const DECADES: [value: number, label: string][] = [
    [1, '1'],
    [1e-2, '10⁻²'],
    [1e-4, '10⁻⁴'],
    [1e-6, '10⁻⁶'],
    [1e-8, '10⁻⁸']
  ];

  let width = $state(INITIAL_WIDTH / 3);
  const frame = $derived(plotFrame(width, { height: HEIGHT, left: 40, right: 12, bottom: 50 }));
  const x = $derived(scaleLinear([...range], [frame.left, frame.right]));
  const y = $derived(scaleLog([FLOOR, 1], [frame.bottom, frame.top]));
  const rate = $derived(labBitErrorRate(kind, snrDb));
  const points = $derived(
    Array.from({ length: SAMPLES }, (_, k) => {
      const db = range[0] + ((range[1] - range[0]) * k) / (SAMPLES - 1);
      return { x: db, y: labBitErrorRate(kind, db) };
    }).filter((point) => point.y > FLOOR / 100)
  );
</script>

<Plot {frame} bind:width>
  <Axis
    scale={y}
    side="left"
    format={(value) => DECADES.find(([decade]) => decade === value)?.[1] ?? ''}
    values={DECADES.map(([decade]) => decade)}
    title="Bitfehlerrate"
  />
  <Axis scale={x} side="bottom" format={(v) => formatLocaleNumber(v)} title="Störabstand E_s/N₀ in dB" />
  <Threshold scale={y} value={REFERENCE_BER} label="Ziel 10⁻⁶" />
  <Series {x} {y} lines={[{ id: 'error-rate', color: SERIES[0], points }]} />
  <Cursor
    scale={x}
    bind:value={snrDb}
    label="Störabstand"
    format={(v) => `${formatFixed(v, 1)} dB`}
    snap={(v) => Math.round(v / step) * step}
  />
  {#if rate >= FLOOR}<circle cx={x(snrDb)} cy={y(rate)} r="5" class="point" />{/if}
</Plot>

<style>
  .point {
    fill: var(--color-marker);
    stroke: var(--color-surface);
    stroke-width: 2;
    pointer-events: none;
  }
</style>
