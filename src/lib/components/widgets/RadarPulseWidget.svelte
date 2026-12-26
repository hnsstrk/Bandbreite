<script lang="ts">
  /**
   * W1 – Radar-Impuls als Weg-Zeit-Diagramm: Jeder Impuls ist eine schräge Linie
   * zum Ziel und zurück. Trifft das Echo erst nach dem nächsten Sendeimpuls ein,
   * führt die gestrichelte Linie zur scheinbaren Entfernung. Daneben die Lupe mit
   * Impulsdauer und Auflösung. Rechnung in RadarPulseModel.ts.
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { formatDistance, formatLocaleNumber, formatNumber } from '$lib/utils/formatting';
  import RadarPulseLens from './RadarPulseLens.svelte';
  import RadarPulsePlot from './RadarPulsePlot.svelte';
  import { computeRadarPulse, shownPeriods, RADAR_PULSE_LIMITS } from './RadarPulseModel';

  /** Dauer eines Durchlaufs der Zeitachse in Echtzeit-Millisekunden */
  const CYCLE_MS = 9000;
  /** Ab dieser Bühnenbreite steht die Lupe neben dem Diagramm. */
  const SIDE_BY_SIDE = 820;
  const LENS_WIDTH = 300;
  const GAP = 24;

  let rangeM = $state<number>(RADAR_PULSE_LIMITS.rangeM.default);
  let pulseWidthS = $state<number>(RADAR_PULSE_LIMITS.pulseWidthS.default);
  let prfHz = $state<number>(RADAR_PULSE_LIMITS.prfHz.default);

  const result = $derived(computeRadarPulse(rangeM, pulseWidthS, prfHz));
  /** Länge der Zeitachse in s */
  const spanS = $derived(shownPeriods(result.skippedPeriods) * result.priS);

  const loop = new AnimationLoop();
  loop.playing = false;
  $effect(() => loop.attach());

  /** Angehalten vor dem ersten Start steht der Impuls gerade am Ziel. */
  let touched = $state(false);
  const tS = $derived(
    touched || loop.playing ? ((loop.elapsedMs % CYCLE_MS) / CYCLE_MS) * spanS : result.roundTripS / 2
  );
  function handleToggle() {
    if (!touched) loop.elapsedMs = 0;
    touched = true;
    loop.toggle();
  }
  function handleTimeChange(seconds: number) {
    touched = true;
    loop.playing = false;
    loop.elapsedMs = (Math.min(seconds, spanS * (1 - 1e-6)) / spanS) * CYCLE_MS;
  }

  const us = (seconds: number) => formatNumber(seconds * 1e6, 1);
</script>

<WidgetFrame
  title="Impuls, Laufzeit und Eindeutigkeit"
  description="Weg-Zeit-Diagramm eines Pulsradars. Waagerecht die Zeit über mehrere Pulsperioden, senkrecht die Entfernung. Jeder Impuls läuft als schräge Linie zum Ziel und zurück. Liegt das Ziel jenseits der eindeutigen Entfernung, kommt das Echo erst nach dem nächsten Sendeimpuls an, und das Radar liest eine zu kleine Entfernung ab. Daneben eine Lupe mit Impulsdauer und Entfernungsauflösung."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={handleToggle}
  interactive
  footnote="Laufzeit t = 2R/c, Auflösung ΔR = c·τ/2, eindeutige Entfernung c/(2·PRF). Im großen Bild ist der Impuls ohne Dauer gezeichnet, die Lupe zeigt sie maßstäblich."
>
  {#snippet children(stageWidth)}
    {@const usable = Math.max(280, stageWidth - 24)}
    {@const wide = stageWidth >= SIDE_BY_SIDE}
    <div class="stage" class:stage--split={wide}>
      <RadarPulsePlot
        width={wide ? usable - LENS_WIDTH - GAP : usable}
        {rangeM}
        {result}
        {spanS}
        {tS}
        onchange={handleTimeChange}
      />
      <RadarPulseLens width={wide ? LENS_WIDTH : usable} {pulseWidthS} resolutionM={result.rangeResolutionM} />
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Aktuelle Werte des Radar-Impuls-Widgets</caption>
      <tbody>
        <tr><th scope="row">Zielentfernung</th><td>{formatDistance(rangeM, 1)}</td></tr>
        <tr><th scope="row">Impulsdauer</th><td>{us(pulseWidthS)} µs</td></tr>
        <tr><th scope="row">PRF</th><td>{formatLocaleNumber(prfHz)} Hz</td></tr>
        <tr><th scope="row">Laufzeit</th><td>{us(result.roundTripS)} µs</td></tr>
        <tr><th scope="row">Entfernungsauflösung</th><td>{formatDistance(result.rangeResolutionM, 1)}</td></tr>
        <tr><th scope="row">Eindeutige Entfernung</th><td>{formatDistance(result.unambiguousRangeM, 1)}</td></tr>
        <tr><th scope="row">Scheinbare Entfernung</th><td>{formatDistance(result.apparentRangeM, 1)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Zielentfernung R"
      bind:value={rangeM}
      min={RADAR_PULSE_LIMITS.rangeM.min}
      max={RADAR_PULSE_LIMITS.rangeM.max}
      scale="log"
      format={(v) => formatDistance(v, 1)}
      unitSymbol="m"
    />
    <Slider
      label="Impulsdauer τ"
      bind:value={pulseWidthS}
      min={RADAR_PULSE_LIMITS.pulseWidthS.min}
      max={RADAR_PULSE_LIMITS.pulseWidthS.max}
      scale="log"
      format={(v) => `${us(v)} µs`}
      unitSymbol="µs"
    />
    <Slider
      label="Pulswiederholfrequenz PRF"
      bind:value={prfHz}
      min={RADAR_PULSE_LIMITS.prfHz.min}
      max={RADAR_PULSE_LIMITS.prfHz.max}
      scale="log"
      format={(v) => `${formatLocaleNumber(v)} Hz`}
      unitSymbol="Hz"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Radar liest ab"
      value={formatDistance(result.apparentRangeM, 1)}
      emphasis="hero"
      hint={result.ambiguous ? `falsch: Ziel bei ${formatDistance(rangeM, 1)}` : 'richtige Entfernung'}
      copyable={false}
    />
    <ResultCard label="Laufzeit 2R/c" value={us(result.roundTripS)} unit="µs" copyable={false} />
    <ResultCard label="Auflösung c·τ/2" value={formatDistance(result.rangeResolutionM, 1)} copyable={false} />
    <ResultCard label="Eindeutig bis c/(2·PRF)" value={formatDistance(result.unambiguousRangeM, 1)} copyable={false} />
  {/snippet}

  {#snippet note()}
    {#if result.ambiguous}
      <Callout tone="warning" title="Mehrdeutigkeit">
        Das Ziel liegt jenseits der eindeutigen Entfernung – das Echo wird dem falschen Impuls zugeordnet. Angezeigt
        würden {formatDistance(result.apparentRangeM, 1)}. PRF senken oder Entfernung verringern.
      </Callout>
    {:else if result.blind}
      <Callout tone="warning" title="Blindbereich">
        Das Echo trifft ein, während noch gesendet wird – Ziele näher als c·τ/2 sind nicht messbar.
      </Callout>
    {/if}
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    gap: 1rem 1.5rem;
    align-items: end;
  }

  .stage--split {
    grid-template-columns: minmax(0, 1fr) 300px;
  }
</style>
