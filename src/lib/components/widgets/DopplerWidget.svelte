<script lang="ts">
  /**
   * W2 – Doppler: gesendete Welle, Welle am Ziel und Echo untereinander, damit
   * die zweifache Stauchung zu sehen ist. Daneben das, was das Radar misst: Die
   * Echophase dreht sich je λ/2 Annäherung einmal. Rechnung in DopplerModel.ts.
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { formatFrequency, formatLocaleNumber, formatNumber, formatWavelength } from '$lib/utils/formatting';
  import DopplerPhaseDial from './DopplerPhaseDial.svelte';
  import DopplerWaves from './DopplerWaves.svelte';
  import {
    computeDoppler,
    msToKmh,
    DOPPLER_CARRIERS,
    DOPPLER_VELOCITY_LIMITS,
    DEFAULT_DOPPLER_CARRIER_ID
  } from './DopplerModel';

  /** Dauer einer Wellenlänge und einer Phasendrehung in der Animation (ms) */
  const CYCLE_MS = 3000;
  /** Startbild: Ziel um λ/12 weiter, Phase bei 60° */
  const START_CYCLES = 1 / 6;
  /** Ab dieser Bühnenbreite steht das Phasenbild daneben. */
  const SIDE_BY_SIDE = 860;
  const DIAL_WIDTH = 280;
  const GAP = 32;

  let velocityMs = $state<number>(DOPPLER_VELOCITY_LIMITS.default);
  let carrierId = $state<string>(DEFAULT_DOPPLER_CARRIER_ID);

  const loop = new AnimationLoop();
  loop.playing = false;
  loop.elapsedMs = START_CYCLES * CYCLE_MS;
  $effect(() => loop.attach());
  const cycles = $derived((loop.elapsedMs / CYCLE_MS) % 1);

  const carrier = $derived(DOPPLER_CARRIERS.find((c) => c.id === carrierId) ?? DOPPLER_CARRIERS[0]);
  const result = $derived(computeDoppler(velocityMs, carrier.frequencyHz));
  const directionLabel = $derived(
    result.direction === 'naehert' ? 'nähert sich' : result.direction === 'entfernt' ? 'entfernt sich' : 'ruht'
  );
  const carrierOptions = DOPPLER_CARRIERS.map((c) => ({ value: c.id, label: c.label }));
</script>

<WidgetFrame
  title="Doppler-Verschiebung"
  description="Drei Wellenzüge untereinander: Die gesendete Welle hat den Abstand Lambda. Am Ziel, das sich nähert, ist sie einmal gestaucht, als Echo zweimal. Entfernt sich das Ziel, ist sie gedehnt. Daneben ein Phasenzeiger: Bewegt sich das Ziel um eine halbe Wellenlänge, dreht sich die Phase des Echos einmal ganz."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={() => loop.toggle()}
  footnote="Die Stauchung ist stark übertrieben: Real beträgt sie 2v/c, bei 100 m/s nur 7·10⁻⁷. Die Phasendrehung stimmt, sie läuft nur verlangsamt."
>
  {#snippet children(stageWidth)}
    {@const usable = Math.max(280, stageWidth - 24)}
    {@const wide = stageWidth >= SIDE_BY_SIDE}
    <div class="stage" class:stage--split={wide}>
      <DopplerWaves width={wide ? usable - DIAL_WIDTH - GAP : usable} {velocityMs} target={carrier.target} {cycles} />
      <DopplerPhaseDial
        width={wide ? DIAL_WIDTH : usable}
        {velocityMs}
        wavelengthM={result.wavelengthM}
        dopplerHz={result.dopplerHz}
        {cycles}
      />
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Aktuelle Werte des Doppler-Widgets</caption>
      <tbody>
        <tr><th scope="row">Trägerfrequenz</th><td>{formatFrequency(carrier.frequencyHz, 3)}</td></tr>
        <tr
          ><th scope="row">Radialgeschwindigkeit</th><td
            >{formatNumber(velocityMs, 0)} m/s ({formatNumber(msToKmh(velocityMs), 0)} km/h)</td
          ></tr
        >
        <tr><th scope="row">Doppler-Frequenz</th><td>{formatLocaleNumber(result.dopplerHz, { maxFrac: 1 })} Hz</td></tr>
        <tr><th scope="row">Halbe Wellenlänge</th><td>{formatWavelength(result.wavelengthM / 2)}</td></tr>
        <tr><th scope="row">Richtung</th><td>Ziel {directionLabel}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select label="Trägerfrequenz" bind:value={carrierId} options={carrierOptions} />
    <Slider
      label="Radialgeschwindigkeit v"
      bind:value={velocityMs}
      min={DOPPLER_VELOCITY_LIMITS.min}
      max={DOPPLER_VELOCITY_LIMITS.max}
      step={1}
      format={(v) => `${formatNumber(v, 0)} m/s`}
      unitSymbol="m/s"
      ticks={[
        { at: -300, label: '−300' },
        { at: 0, label: '0' },
        { at: 300, label: '+300' }
      ]}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Doppler-Frequenz"
      value={formatLocaleNumber(result.dopplerHz, { maxFrac: 0 })}
      unit="Hz"
      emphasis="hero"
      hint="f_d = 2·v·f/c"
      copyable={false}
    />
    <ResultCard
      label="Ziel {directionLabel}"
      value="{formatNumber(Math.abs(velocityMs), 0)} m/s"
      secondary="= {formatLocaleNumber(msToKmh(Math.abs(velocityMs)))} km/h"
      hint={velocityMs > 0 ? 'Frequenz steigt' : velocityMs < 0 ? 'Frequenz sinkt' : 'Frequenz bleibt gleich'}
      copyable={false}
    />
    <ResultCard
      label="Wellenlänge λ"
      value={formatWavelength(result.wavelengthM)}
      hint="bei {formatLocaleNumber(carrier.frequencyHz / 1e9, { maxFrac: 3 })} GHz"
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    gap: 1rem 2rem;
    align-items: center;
  }

  .stage--split {
    grid-template-columns: minmax(0, 1fr) 280px;
  }
</style>
