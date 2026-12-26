<script lang="ts">
  /**
   * Fourier-Synthese: Rechteck, Dreieck oder Sägezahn aus n Harmonischen.
   * Links die einzelnen Schwingungen und ihre Summe über der Idealkurve, rechts
   * das Linienspektrum mit Vorzeichen. Gerechnet wird in FourierSynthesisModel.ts.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { Axis, INITIAL_WIDTH, Plot, REST, SERIES, Series, plotFrame, shortNumber } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { formatNumber, formatPercentage } from '$lib/utils/formatting';
  import { TWO_PI } from '$lib/utils/modulationMath';
  import FourierSpectrum from './FourierSpectrum.svelte';
  import {
    SHAPE_LABELS,
    SYNTHESIS_LIMITS,
    activeHarmonics,
    overshootFraction,
    peakValue,
    synthesisCurve,
    type SynthesisShape
  } from './FourierSynthesisModel';

  const SIDE_BY_SIDE = 820;
  const HEIGHT = 330;
  const CYCLES = 2;
  /** Stützstellen: mindestens 24 je Periode der 25. Harmonischen */
  const SAMPLES = 1201;
  let shapeValue = $state<string>('rechteck');
  let harmonicCount = $state<number>(SYNTHESIS_LIMITS.harmonics.default);

  const shape = $derived(shapeValue as SynthesisShape);
  const curve = $derived(synthesisCurve(shape, harmonicCount, CYCLES, SAMPLES));
  const active = $derived(activeHarmonics(shape, harmonicCount));
  const peak = $derived(peakValue(shape, harmonicCount));
  /** Überschwingen an der Sprungstelle, bezogen auf die Sprunghöhe (Gibbs). */
  const overshoot = $derived(overshootFraction(shape, harmonicCount));

  let timeWidth = $state(INITIAL_WIDTH / 2);
  const time = $derived(plotFrame(timeWidth, { height: HEIGHT, left: 36, right: 10, bottom: 50 }));
  const tx = $derived(scaleLinear([0, CYCLES], [time.left, time.right]));
  const ty = $derived(scaleLinear([-1.4, 1.4], [time.bottom, time.top]));
  const parts = $derived(
    active.map((harmonic) => ({
      id: `h${harmonic.order}`,
      color: REST,
      points: curve.map((p) => ({
        x: p.u * CYCLES,
        y: harmonic.amplitude * Math.sin(TWO_PI * harmonic.order * p.u * CYCLES)
      }))
    }))
  );
  const sums = $derived([
    {
      id: 'ideal',
      color: 'var(--color-ink)',
      dashed: true,
      points: curve.map((p) => ({ x: p.u * CYCLES, y: p.ideal }))
    },
    { id: 'sum', color: SERIES[0], points: curve.map((p) => ({ x: p.u * CYCLES, y: p.sum })) }
  ]);
</script>

<WidgetFrame
  title="Fourier-Synthese: Signal aus Harmonischen"
  description="Links addieren sich die einzelnen Sinusschwingungen zur Summe, dahinter gestrichelt die Idealkurve. Mit jeder weiteren Harmonischen werden die Flanken steiler, an den Sprüngen bleibt ein Überschwinger. Rechts zeigt das Linienspektrum die Amplitude jeder Harmonischen; negative Vorzeichen zeigen nach unten."
  footnote="Die Idealkurve läuft zwischen −1 und +1. Reihenkoeffizienten nach Bronstein/Semendjajew; Rechteck und Dreieck enthalten nur ungerade Harmonische."
>
  {#snippet children(stageWidth)}
    <div class="stage" class:stage--split={stageWidth >= SIDE_BY_SIDE}>
      <div>
        <Plot frame={time} bind:width={timeWidth}>
          <Axis
            scale={ty}
            side="left"
            format={(v) => shortNumber(v)}
            values={[-1, 0, 1]}
            title="Summe und einzelne Harmonische"
          />
          <Axis
            scale={tx}
            side="bottom"
            format={(v) => shortNumber(v)}
            title="Zeit in Perioden"
            values={[0, 0.5, 1, 1.5, 2]}
          />
          <g class="parts"><Series x={tx} y={ty} lines={parts} /></g>
          <Series x={tx} y={ty} lines={sums} />
        </Plot>
        <ul class="names">
          <li><span class="stroke stroke--sum"></span>Summe</li>
          <li><span class="stroke"></span>{active.length === 1 ? 'Grundwelle' : `${active.length} Harmonische`}</li>
          <li><span class="stroke stroke--ideal"></span>Ideal</li>
        </ul>
      </div>
      <div>
        <FourierSpectrum {shape} {harmonicCount} />
      </div>
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Harmonische der {SHAPE_LABELS[shape]}schwingung</caption>
      <thead>
        <tr><th scope="col">Ordnung n</th><th scope="col">Frequenz</th><th scope="col">Amplitude</th></tr>
      </thead>
      <tbody>
        {#each active as harmonic (harmonic.order)}
          <tr>
            <td>{harmonic.order}</td>
            <td>{harmonic.order}·f₀</td>
            <td>{formatNumber(harmonic.amplitude, 4)}</td>
          </tr>
        {/each}
        <tr><th scope="row">Spitzenwert der Teilsumme</th><td>—</td><td>{formatNumber(peak, 4)}</td></tr>
        <tr><th scope="row">Überschwingen (Sprunghöhe)</th><td>—</td><td>{formatPercentage(overshoot * 100, 2)}</td></tr
        >
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select
      label="Signalform"
      bind:value={shapeValue}
      options={Object.entries(SHAPE_LABELS).map(([value, label]) => ({ value, label }))}
    />
    <Slider
      label="Zahl der Harmonischen n"
      bind:value={harmonicCount}
      min={SYNTHESIS_LIMITS.harmonics.min}
      max={SYNTHESIS_LIMITS.harmonics.max}
      step={1}
      format={(v) => `bis n = ${formatNumber(v, 0)}`}
      unitSymbol="Harmonische"
      ticks={[
        { at: 1, label: '1' },
        { at: 9, label: '9' },
        { at: 25, label: '25' }
      ]}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Mitgerechnete Harmonische"
      value={formatNumber(active.length, 0)}
      emphasis="hero"
      hint="höchste Ordnung n = {formatNumber(active.at(-1)?.order ?? 0, 0)}"
      copyable={false}
    />
    <ResultCard
      label="Amplitude der Grundwelle"
      value={formatNumber(Math.abs(active[0]?.amplitude ?? 0), 4)}
      hint={shape === 'rechteck'
        ? '4/π beim Rechteck'
        : shape === 'dreieck'
          ? '8/π² beim Dreieck'
          : '2/π beim Sägezahn'}
      copyable={false}
    />
    <ResultCard
      label="Überschwingen (Gibbs)"
      value={formatPercentage(overshoot * 100, 1)}
      hint={shape === 'dreieck'
        ? 'stetiger Verlauf — kein Überschwingen'
        : 'bezogen auf die Sprunghöhe; bleibt bei rund 9 %'}
      tone={overshoot > 0.05 ? 'warning' : 'neutral'}
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
  }

  .stage--split {
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  }

  .stage > div {
    min-width: 0;
  }

  .parts :global(path) {
    stroke-width: 1;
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

  .stroke {
    width: 1.25rem;
    border-top: 1px solid var(--color-rest);
  }

  .stroke--sum {
    border-top: 2px solid var(--color-series-1);
  }

  .stroke--ideal {
    border-top: 2px dashed var(--color-ink);
  }
</style>
