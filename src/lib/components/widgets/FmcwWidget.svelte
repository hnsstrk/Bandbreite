<script lang="ts">
  /**
   * FMCW-Radar: oben Sende- und Echorampe, darunter ihre Differenzfrequenz,
   * daneben das Spektrum, in Metern abgelesen. Am Rampenanfang gehört das Echo
   * noch zur vorigen Rampe; dieser Bereich ist grau und nicht auswertbar.
   * Rechnung in FmcwModel.ts (Formeln aus $lib/utils/radar).
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import MathText from '$lib/components/ui/MathText.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { formatDistance, formatFrequency, formatNumber, formatWavelength } from '$lib/utils/formatting';
  import { calculateBeatFrequency } from '$lib/utils/radar';
  import FmcwRampPlot from './FmcwRampPlot.svelte';
  import FmcwSpectrumPlot from './FmcwSpectrumPlot.svelte';
  import { computeFmcw, resolutionCells, FMCW_BAND_HZ, FMCW_CENTER_FREQUENCY_HZ, FMCW_LIMITS } from './FmcwModel';

  /** Dauer einer Rampe in der Animation (ms) */
  const RAMP_MS = 3000;
  /** Gezeigte Rampen */
  const RAMPS = 2;
  /** Ab dieser Bühnenbreite steht das Spektrum neben den Rampen. */
  const SIDE_BY_SIDE = 820;

  let bandwidthHz = $state<number>(FMCW_LIMITS.bandwidthHz.default);
  let rampDurationS = $state<number>(FMCW_LIMITS.rampDurationS.default);
  let rangeM = $state<number>(FMCW_LIMITS.rangeM.default);

  const loop = new AnimationLoop();
  loop.playing = false;
  /** Startbild: Rampenmitte */
  loop.elapsedMs = RAMP_MS / 2;
  $effect(() => loop.attach());

  const result = $derived(computeFmcw(rangeM, bandwidthHz, rampDurationS));
  const cells = $derived(resolutionCells(rangeM, result.rangeResolutionM));
  /** Zeit seit Beginn der ersten Rampe in Rampendauern */
  const rampTime = $derived((loop.elapsedMs / RAMP_MS) % RAMPS);
  function handleTimeChange(ramps: number) {
    loop.playing = false;
    loop.elapsedMs = Math.min(ramps, RAMPS - 1e-6) * RAMP_MS;
  }
</script>

<WidgetFrame
  title="FMCW: Rampe, Laufzeit, Beat-Frequenz"
  description="Oben steigt die Sendefrequenz als Rampe über die Bandbreite an, das Echo folgt um die Laufzeit verschoben. Der senkrechte Abstand ist die Beat-Frequenz. Darunter die Beat-Frequenz über der Zeit: konstant, nur am Rampenanfang nicht auswertbar, weil das Echo dort noch zur vorigen Rampe gehört. Daneben das Spektrum mit einer Linie, deren Lage die Entfernung angibt."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={() => loop.toggle()}
  interactive
  footnote="Der Zeitversatz des Echos ist übertrieben gezeichnet: real sind es {formatNumber(
    result.delayFraction * 100,
    2
  )} % der Rampendauer. Mittenfrequenz {formatFrequency(FMCW_CENTER_FREQUENCY_HZ, 0)} (Kfz-Radar, {formatFrequency(
    FMCW_BAND_HZ.min,
    0
  )} bis {formatFrequency(FMCW_BAND_HZ.max, 0)}, ETSI EN 302 264)."
>
  {#snippet children(stageWidth)}
    <div class="stage" class:stage--split={stageWidth >= SIDE_BY_SIDE}>
      <FmcwRampPlot {result} {rampDurationS} ramps={RAMPS} time={rampTime} onchange={handleTimeChange} />
      <FmcwSpectrumPlot
        {rangeM}
        maxRangeM={FMCW_LIMITS.rangeM.max}
        minRangeM={FMCW_LIMITS.rangeM.min}
        beatAt={(meters) => calculateBeatFrequency(meters, bandwidthHz, rampDurationS)}
        onchange={(meters) => (rangeM = meters)}
      />
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Aktuelle Werte des FMCW-Widgets</caption>
      <tbody>
        <tr><th scope="row">Bandbreite B</th><td>{formatFrequency(bandwidthHz, 2)}</td></tr>
        <tr><th scope="row">Rampendauer T</th><td>{formatNumber(rampDurationS * 1e6, 0)} µs</td></tr>
        <tr><th scope="row">Entfernung R</th><td>{formatDistance(rangeM, 0)}</td></tr>
        <tr><th scope="row">Laufzeit τ = 2R/c</th><td>{formatNumber(result.delayS * 1e9, 0)} ns</td></tr>
        <tr><th scope="row"><MathText text="Beat-Frequenz f_b" /></th><td>{formatFrequency(result.beatHz, 2)}</td></tr>
        <tr><th scope="row">Entfernungsauflösung ΔR</th><td>{formatWavelength(result.rangeResolutionM, 1)}</td></tr>
        <tr><th scope="row">Auflösbare Zellen bis R</th><td>{formatNumber(cells, 0)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Chirp-Bandbreite B"
      bind:value={bandwidthHz}
      min={FMCW_LIMITS.bandwidthHz.min}
      max={FMCW_LIMITS.bandwidthHz.max}
      step={50e6}
      format={(v) => formatFrequency(v, 2)}
      unitSymbol="Hz"
    />
    <Slider
      label="Rampendauer T"
      bind:value={rampDurationS}
      min={FMCW_LIMITS.rampDurationS.min}
      max={FMCW_LIMITS.rampDurationS.max}
      step={1e-6}
      format={(v) => `${formatNumber(v * 1e6, 0)} µs`}
      unitSymbol="µs"
    />
    <Slider
      label="Zielentfernung R"
      bind:value={rangeM}
      min={FMCW_LIMITS.rangeM.min}
      max={FMCW_LIMITS.rangeM.max}
      step={1}
      format={(v) => formatDistance(v, 0)}
      unitSymbol="m"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Beat-Frequenz"
      hint="f_b = 2·R·B/(c·T)"
      value={formatFrequency(result.beatHz, 2)}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Auflösung ΔR = c/(2·B)"
      value={formatWavelength(result.rangeResolutionM, 1)}
      hint="hängt nur von der Bandbreite ab: {formatNumber(cells, 0)} Zellen bis {formatDistance(rangeM, 0)}"
      copyable={false}
    />
    <ResultCard
      label="Rampensteilheit B/T"
      value={formatNumber(result.slopeHzPerS / 1e12, 2)}
      unit="MHz/µs"
      hint="steiler: höhere Beat-Frequenz, schnellerer Umsetzer"
      copyable={false}
    />
  {/snippet}

  {#snippet note()}
    {#if result.delayCritical}
      <Callout tone="warning" title="Lange Laufzeit">
        Die Laufzeit belegt bereits {formatNumber(result.delayFraction * 100, 0)} % der Rampe. Der auswertbare Teil wird knapp.
      </Callout>
    {/if}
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
    grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
  }
</style>
