<script lang="ts">
  /** Linienspektrum der Fourier-Synthese mit Vorzeichen und Hüllkurve 1/n bzw. 1/n². */
  import { scaleLinear } from 'd3-scale';
  import { Axis, INITIAL_WIDTH, Plot, Series, plotFrame, shortNumber } from '$lib/components/plot';
  import SceneLabel from './SceneLabel.svelte';
  import { SYNTHESIS_LIMITS, harmonics, type SynthesisShape } from './FourierSynthesisModel';

  interface Props {
    shape: SynthesisShape;
    /** Höchste addierte Ordnung */
    harmonicCount: number;
  }

  let { shape, harmonicCount }: Props = $props();

  const HEIGHT = 330;
  /** Potenz, mit der die Beträge über der Ordnung n fallen */
  const DECAY: Record<SynthesisShape, { power: 1 | 2; law: string }> = {
    rechteck: { power: 1, law: 'fällt mit 1/n' },
    dreieck: { power: 2, law: 'fällt mit 1/n²' },
    saegezahn: { power: 1, law: 'fällt mit 1/n' }
  };
  const ORDER_TICKS = [1, 5, 9, 13, 17, 21, 25];

  const all = $derived(harmonics(shape, SYNTHESIS_LIMITS.harmonics.max).filter((line) => line.amplitude !== 0));
  let lineWidth = $state(INITIAL_WIDTH / 2);
  const spectrum = $derived(plotFrame(lineWidth, { height: HEIGHT, left: 40, right: 10, bottom: 50 }));
  const sx = $derived(scaleLinear([0, SYNTHESIS_LIMITS.harmonics.max + 1], [spectrum.left, spectrum.right]));
  const sy = $derived(scaleLinear([-0.5, 1.35], [spectrum.bottom, spectrum.top]));
  const first = $derived(Math.abs(all[0].amplitude));
  const envelope = $derived(
    Array.from({ length: 97 }, (_, k) => {
      const order = 1 + k / 4;
      return { x: order, y: first / order ** DECAY[shape].power };
    })
  );
</script>

<Plot frame={spectrum} bind:width={lineWidth}>
  <Axis scale={sy} side="left" format={(v) => shortNumber(v)} title="Amplitude mit Vorzeichen" />
  <Axis scale={sx} side="bottom" format={(v) => shortNumber(v)} title="Ordnung n" values={ORDER_TICKS} grid={false} />
  <Series
    x={sx}
    y={sy}
    lines={[{ id: 'envelope', color: 'var(--color-ink-subtle)', dashed: true, points: envelope }]}
  />
  <SceneLabel x={sx(4.2)} y={sy(first / 3 ** DECAY[shape].power) - 14}>{DECAY[shape].law}</SceneLabel>
  <line x1={spectrum.left} x2={spectrum.right} y1={sy(0)} y2={sy(0)} class="zero" />
  {#each all as line (line.order)}
    {@const used = line.order <= harmonicCount}
    <line x1={sx(line.order)} x2={sx(line.order)} y1={sy(0)} y2={sy(line.amplitude)} class="line" class:used />
    <circle cx={sx(line.order)} cy={sy(line.amplitude)} r="3.5" class="tip" class:used />
  {/each}
</Plot>
<ul class="names">
  <li><span class="dot dot--used"></span>in der Summe</li>
  <li><span class="dot"></span>noch nicht addiert</li>
</ul>

<style>
  .zero {
    stroke: var(--color-axis);
  }

  .line {
    stroke: var(--color-rest);
    stroke-width: 2;
  }

  .tip {
    fill: var(--color-surface);
    stroke: var(--color-rest);
    stroke-width: 1.5;
  }

  .line.used {
    stroke: var(--color-series-1);
  }

  .tip.used {
    fill: var(--color-series-1);
    stroke: var(--color-series-1);
  }

  .dot {
    width: 0.5rem;
    height: 0.5rem;
    border: 1.5px solid var(--color-rest);
    border-radius: 50%;
  }

  .dot--used {
    border-color: var(--color-series-1);
    background-color: var(--color-series-1);
  }

  .names {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1rem;
    margin: 0.25rem 0 0;
    padding: 0 0 0 2.25rem;
    list-style: none;
    font-size: var(--font-size-xs);
    color: var(--color-ink-muted);
  }

  .names li {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }
</style>
