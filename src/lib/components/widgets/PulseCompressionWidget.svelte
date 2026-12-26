<script lang="ts">
  /**
   * Pulskompression: zwei Ziele im Abstand von 1 km. Oben ihre langen Echos, die
   * sich fast ganz überlappen, darunter der Ausgang des angepassten Filters auf
   * derselben Entfernungsachse, daneben eine Lupe in dB. Rechnung in
   * PulseCompressionModel.ts.
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { calculateBandwidthRangeResolution } from '$lib/utils/radar';
  import {
    formatDistance,
    formatFrequency,
    formatLocaleNumber,
    formatNumber,
    formatPowerDb
  } from '$lib/utils/formatting';
  import PulseCompressionLens from './PulseCompressionLens.svelte';
  import PulseCompressionPlot from './PulseCompressionPlot.svelte';
  import {
    computePulseCompression,
    FIRST_SIDELOBE_AT,
    FIRST_SIDELOBE_DB,
    PULSE_COMPRESSION_LIMITS,
    TARGET_SEPARATION_M
  } from './PulseCompressionModel';

  /** Ab dieser Bühnenbreite steht die Lupe daneben. */
  const SIDE_BY_SIDE = 820;

  let bandwidthHz = $state<number>(PULSE_COMPRESSION_LIMITS.bandwidthHz.default);
  let pulseWidthS = $state<number>(PULSE_COMPRESSION_LIMITS.pulseWidthS.default);

  const result = $derived(computePulseCompression(bandwidthHz, pulseWidthS));
  /** Entfernung, die 1/B entspricht, auch wenn der Impuls selbst kürzer ist */
  const cellM = $derived(calculateBandwidthRangeResolution(bandwidthHz));
  const separated = $derived(result.compressedResolutionM < TARGET_SEPARATION_M);
  const us = (seconds: number) => `${formatNumber(seconds * 1e6, 2)} µs`;
</script>

<WidgetFrame
  title="Pulskompression: Chirp und angepasstes Filter"
  description="Zwei Ziele im Abstand von einem Kilometer. Oben ihre Echos: lange Wellenzüge mit steigender Frequenz, die sich überlappen. Unten der Ausgang des angepassten Filters auf derselben Entfernungsachse: zwei schmale Spitzen. Daneben eine Lupe in Dezibel mit der Breite 1 durch B und dem ersten Nebenzipfel."
  footnote="Die Schwingungen im Echo sind schematisch. Beide Ziele sind gleich stark und einzeln gezeichnet. Ungewichteter Chirp (Skolnik, 3. Aufl., §6.5); der Filterausgang dauert 2τ."
>
  {#snippet children(stageWidth)}
    <div class="stage" class:stage--split={stageWidth >= SIDE_BY_SIDE}>
      <PulseCompressionPlot rawResolutionM={result.rawResolutionM} {cellM} timeBandwidth={result.gain} />
      <PulseCompressionLens {cellM} timeBandwidth={result.gain} />
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Aktuelle Werte der Pulskompression</caption>
      <tbody>
        <tr><th scope="row">Chirp-Bandbreite B</th><td>{formatFrequency(bandwidthHz, 2)}</td></tr>
        <tr><th scope="row">Sendeimpulsdauer τ</th><td>{us(pulseWidthS)}</td></tr>
        <tr><th scope="row">Kompressionsgewinn B·τ</th><td>{formatNumber(result.gain, 0)}</td></tr>
        <tr><th scope="row">Kompressionsgewinn in dB</th><td>{formatPowerDb(result.gainDb, 1)}</td></tr>
        <tr><th scope="row">Komprimierte Dauer 1/B</th><td>{us(result.compressedS)}</td></tr>
        <tr><th scope="row">Auflösung ohne Kompression</th><td>{formatDistance(result.rawResolutionM, 0)}</td></tr>
        <tr><th scope="row">Auflösung mit Kompression</th><td>{formatDistance(result.compressedResolutionM, 0)}</td></tr
        >
        <tr
          ><th scope="row">Erster Nebenzipfel</th><td
            >{formatPowerDb(FIRST_SIDELOBE_DB, 1)} bei {formatNumber(FIRST_SIDELOBE_AT, 2)}/B</td
          ></tr
        >
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Chirp-Bandbreite B"
      bind:value={bandwidthHz}
      min={PULSE_COMPRESSION_LIMITS.bandwidthHz.min}
      max={PULSE_COMPRESSION_LIMITS.bandwidthHz.max}
      scale="log"
      format={(v) => formatFrequency(v, 2)}
      unitSymbol="Hz"
    />
    <Slider
      label="Sendeimpulsdauer τ"
      bind:value={pulseWidthS}
      min={PULSE_COMPRESSION_LIMITS.pulseWidthS.min}
      max={PULSE_COMPRESSION_LIMITS.pulseWidthS.max}
      step={1e-6}
      format={(v) => us(v)}
      unitSymbol="µs"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Auflösung mit Kompression"
      value={formatDistance(result.compressedResolutionM, 0)}
      hint={separated ? 'die zwei Ziele sind getrennt' : 'zu grob: Die zwei Ziele verschmelzen'}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard label="Auflösung ohne Kompression" value={formatDistance(result.rawResolutionM, 0)} copyable={false} />
    <ResultCard
      label="Kompressionsgewinn B·τ"
      value={formatLocaleNumber(result.gain, { maxFrac: 1 })}
      secondary={formatPowerDb(result.gainDb, 1)}
      hint={result.compresses ? 'um so viel steigt der Störabstand' : 'keine Kompression: B·τ höchstens 1'}
      copyable={false}
    />
    <ResultCard
      label="Dauer nach dem Filter"
      value={us(result.compressedS)}
      hint="statt {us(pulseWidthS)}, gleiche Energie"
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem 2rem;
    align-items: end;
  }

  .stage--split {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  }
</style>
