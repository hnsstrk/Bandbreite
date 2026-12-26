<script lang="ts">
  /**
   * Spannung entlang der Speiseleitung: Hinlaufende und reflektierte Welle
   * bilden eine stehende Welle. Das Verhältnis von Maximum zu Minimum ist das SWR.
   */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Dimension, Plot, SERIES, Series, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber, formatNumber } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';
  import { standingWaveVoltage } from './swrModel';

  interface Props {
    width: number;
    /** Betrag des Reflexionsfaktors */
    reflection: number;
  }

  let { width, reflection }: Props = $props();

  /** Gezeigte Leitungslänge in Wellenlängen */
  const LENGTH = 1.5;
  const STEPS = 240;

  const frame = $derived(plotFrame(width, { height: 330, left: 44, right: 104, top: 34, bottom: 52 }));
  /** Die Antenne sitzt rechts, der Abstand zählt nach links. */
  const x = $derived(scaleLinear([LENGTH, 0], [frame.left, frame.right]));
  const y = $derived(scaleLinear([0, 2], [frame.bottom, frame.top]));
  const lines = $derived([
    {
      id: 'angepasst',
      color: 'var(--color-ink-muted)',
      dashed: true,
      points: [LENGTH, 0].map((d) => ({ x: d, y: 1 }))
    },
    {
      id: 'spannung',
      color: SERIES[0],
      points: Array.from({ length: STEPS + 1 }, (_, i) => {
        const distance = LENGTH * (1 - i / STEPS);
        return { x: distance, y: standingWaveVoltage(reflection, distance) };
      })
    }
  ]);
  const high = $derived(1 + reflection);
  const low = $derived(1 - reflection);
  const wavy = $derived(reflection > 0.03);
</script>

<Plot {frame} aria-hidden="true">
  <SceneLabel x={0} y={13} tone="title">Spannung auf der Leitung</SceneLabel>
  <Axis
    scale={x}
    side="bottom"
    values={[1.5, 1.25, 1, 0.75, 0.5, 0.25, 0]}
    format={(v) => (v === 0 ? '0' : `${formatLocaleNumber(v, { maxFrac: 2 })} λ`)}
    title="Abstand zur Antenne"
  />
  <Axis scale={y} side="left" values={[0, 0.5, 1, 1.5, 2]} format={(v) => formatLocaleNumber(v, { maxFrac: 1 })} />
  <Series {x} {y} {lines} />
  {#if wavy}
    <Dimension from={x(1)} to={x(0.5)} at={frame.top - 2} label="λ/2" />
    <line x1={x(0)} y1={y(high)} x2={frame.right + 18} y2={y(high)} class="help" />
    <line x1={x(0.25)} y1={y(low)} x2={frame.right + 18} y2={y(low)} class="help" />
    <line x1={frame.right + 12} y1={y(high)} x2={frame.right + 12} y2={y(low)} class="span" />
    <SceneLabel x={frame.right + 20} y={y(high) + 4} tone="strong" text={`U_max ${formatNumber(high, 2)}`} />
    <SceneLabel
      x={frame.right + 20}
      y={y(low) + (y(low) - y(high) < 18 ? 14 : 4)}
      tone="strong"
      text={`U_min ${formatNumber(low, 2)}`}
    />
  {/if}
</Plot>

<style>
  .help {
    stroke: var(--color-line-strong);
  }

  .span {
    stroke: var(--color-ink);
    stroke-width: 2;
  }
</style>
