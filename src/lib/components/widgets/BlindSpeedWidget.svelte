<script lang="ts">
  /**
   * Blindgeschwindigkeiten eines MTI-Radars: Bei v_b = n·λ·PRF/2 dreht sich die
   * Echophase von Impuls zu Impuls um ein Vielfaches von 2π — der Festzeichen-
   * filter löscht das Ziel wie ein stehendes. Oben die Antwort mit einer PRF,
   * unten mit zwei gestaffelten. Rechnung in BlindSpeedModel.ts.
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import MathText from '$lib/components/ui/MathText.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { formatDistance, formatFrequency, formatLocaleNumber, formatNumber } from '$lib/utils/formatting';
  import BlindSpeedPlot from './BlindSpeedPlot.svelte';
  import {
    computeBlindSpeeds,
    computeStagger,
    filterResponse,
    msToKmh,
    staggeredResponse,
    velocityAxisEndMs,
    BLIND_SPEED_LIMITS,
    BLIND_SPEED_ORDERS,
    SUPPRESSION_THRESHOLD
  } from './BlindSpeedModel';

  /** Dauer eines Durchlaufs der Zielgeschwindigkeit in ms */
  const SWEEP_MS = 12000;

  let prf1Hz = $state<number>(BLIND_SPEED_LIMITS.prfHz.default);
  let prf2Hz = $state<number>(BLIND_SPEED_LIMITS.prf2Hz.default);
  let frequencyHz = $state<number>(BLIND_SPEED_LIMITS.frequencyHz.default);

  const first = $derived(computeBlindSpeeds(prf1Hz, frequencyHz, BLIND_SPEED_ORDERS));
  const second = $derived(computeBlindSpeeds(prf2Hz, frequencyHz, BLIND_SPEED_ORDERS));
  const stagger = $derived(computeStagger(prf1Hz, prf2Hz, frequencyHz));
  const endMs = $derived(velocityAxisEndMs(first.firstBlindSpeedMs, stagger.commonBlindSpeedMs));

  const loop = new AnimationLoop();
  loop.playing = false;
  $effect(() => loop.attach());

  /** Bis zum ersten Eingriff steht das Ziel auf der ersten Blindgeschwindigkeit. */
  let touched = $state(false);
  const targetMs = $derived(
    touched || loop.playing ? ((loop.elapsedMs % SWEEP_MS) / SWEEP_MS) * endMs : first.firstBlindSpeedMs
  );
  function moveTo(velocityMs: number) {
    touched = true;
    loop.elapsedMs = Math.min(velocityMs / endMs, 1 - 1e-6) * SWEEP_MS;
  }
  function handleToggle() {
    if (!touched) moveTo(targetMs);
    loop.toggle();
  }
  function handleVelocityChange(velocityMs: number) {
    loop.playing = false;
    moveTo(velocityMs);
  }

  const single = $derived(filterResponse(targetMs, first.firstBlindSpeedMs));
  const combined = $derived(staggeredResponse(targetMs, first.firstBlindSpeedMs, second.firstBlindSpeedMs));
  const percent = (share: number) => `${formatNumber(share * 100, 0)} %`;
  const verdict = (share: number) => (share < SUPPRESSION_THRESHOLD ? 'unterdrückt' : 'sichtbar');
</script>

<WidgetFrame
  title="Blindgeschwindigkeiten und gestaffelte PRF"
  description="Antwort eines Festzeichenfilters über der Radialgeschwindigkeit. Oben mit einer Pulswiederholfrequenz: Bei jeder Blindgeschwindigkeit fällt die Kurve auf null, das Ziel verschwindet. Unten mit zwei gestaffelten Pulswiederholfrequenzen: Die Lücken füllen sich bis zur ersten gemeinsamen Blindgeschwindigkeit."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={handleToggle}
  interactive
  footnote="Normierte Antwort eines Zweipuls-Festzeichenfilters (Skolnik, 3. Aufl., §3.2 und §3.3). Graue Bereiche: Antwort unter {percent(
    SUPPRESSION_THRESHOLD
  )} — Annahme für „unterdrückt“."
>
  <BlindSpeedPlot
    {prf1Hz}
    {prf2Hz}
    blind1Ms={first.firstBlindSpeedMs}
    blind2Ms={second.firstBlindSpeedMs}
    commonMs={stagger.commonBlindSpeedMs}
    {endMs}
    {targetMs}
    onchange={handleVelocityChange}
  />

  {#snippet dataTable()}
    <table>
      <caption>Aktuelle Werte des Blindgeschwindigkeits-Widgets</caption>
      <tbody>
        <tr
          ><th scope="row">Sendefrequenz</th><td
            >{formatFrequency(frequencyHz, 2)} (λ = {formatNumber(first.wavelengthM * 100, 1)} cm)</td
          ></tr
        >
        <tr><th scope="row">PRF₁</th><td>{formatLocaleNumber(prf1Hz)} Hz</td></tr>
        <tr><th scope="row">PRF₂</th><td>{formatLocaleNumber(prf2Hz)} Hz</td></tr>
        <tr
          ><th scope="row">Erste Blindgeschwindigkeit (PRF₁)</th><td>{formatNumber(first.firstBlindSpeedMs, 1)} m/s</td
          ></tr
        >
        <tr
          ><th scope="row">Weitere Blindgeschwindigkeiten</th><td
            >{first.blindSpeedsMs.map((v) => `${formatNumber(v, 1)} m/s`).join(', ')}</td
          ></tr
        >
        <tr
          ><th scope="row"><MathText text="Eindeutige Geschwindigkeit ±v_u" /></th><td
            >{formatNumber(first.unambiguousVelocityMs, 1)} m/s</td
          ></tr
        >
        <tr
          ><th scope="row"><MathText text="Eindeutige Entfernung R_u" /></th><td
            >{formatDistance(first.unambiguousRangeM, 1)}</td
          ></tr
        >
        <tr
          ><th scope="row">Erste gemeinsame Lücke der Staffelung</th><td
            >{formatNumber(stagger.commonBlindSpeedMs, 1)} m/s</td
          ></tr
        >
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Pulswiederholfrequenz PRF₁"
      bind:value={prf1Hz}
      min={BLIND_SPEED_LIMITS.prfHz.min}
      max={BLIND_SPEED_LIMITS.prfHz.max}
      step={10}
      format={(v) => `${formatLocaleNumber(v)} Hz`}
      unitSymbol="Hz"
    />
    <Slider
      label="Zweite PRF der Staffelung"
      bind:value={prf2Hz}
      min={BLIND_SPEED_LIMITS.prf2Hz.min}
      max={BLIND_SPEED_LIMITS.prf2Hz.max}
      step={10}
      format={(v) => `${formatLocaleNumber(v)} Hz`}
      unitSymbol="Hz"
    />
    <Slider
      label="Sendefrequenz"
      bind:value={frequencyHz}
      min={BLIND_SPEED_LIMITS.frequencyHz.min}
      max={BLIND_SPEED_LIMITS.frequencyHz.max}
      step={100e6}
      scale="log"
      format={(v) => formatFrequency(v, 2)}
      unitSymbol="Hz"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Erste Blindgeschwindigkeit"
      value={formatNumber(first.firstBlindSpeedMs, 1)}
      unit="m/s"
      secondary="= {formatNumber(msToKmh(first.firstBlindSpeedMs), 0)} km/h"
      hint="v_b = λ·PRF/2"
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Erste gemeinsame Lücke"
      value={stagger.commonBlindSpeedMs > 0 ? formatLocaleNumber(stagger.commonBlindSpeedMs, { maxFrac: 1 }) : '—'}
      unit={stagger.commonBlindSpeedMs > 0 ? 'm/s' : undefined}
      hint="{formatNumber(stagger.gainFactor, 1)}-mal so hoch wie mit einer PRF"
      copyable={false}
    />
    <ResultCard
      label="Ziel mit {formatNumber(targetMs, 0)} m/s"
      value="{verdict(single)} / {verdict(combined)}"
      hint="eine PRF {percent(single)}, gestaffelt {percent(combined)}"
      copyable={false}
    />
    <ResultCard
      label="Eindeutig messbar"
      value="±{formatNumber(first.unambiguousVelocityMs, 1)} m/s"
      secondary="bis {formatDistance(first.unambiguousRangeM, 1)}"
      hint="Höhere PRF: mehr Geschwindigkeit, weniger Entfernung"
      copyable={false}
    />
  {/snippet}
</WidgetFrame>
