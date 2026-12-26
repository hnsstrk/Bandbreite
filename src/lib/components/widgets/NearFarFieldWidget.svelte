<script lang="ts">
  /**
   * Nah- und Fernfeld einer Antenne: Aus Frequenz und Abmessung folgt, wo das
   * Feld nur pendelt, wo die Wellenfronten gekrümmt und wo sie fast eben sind.
   * Gerechnet wird in NearFarFieldModel.ts, gezeichnet in NearFarFieldScene.
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import {
    formatDistance,
    formatFrequency,
    formatLocaleNumber,
    formatNumber,
    formatWavelength
  } from '$lib/utils/formatting';
  import { FAR_FIELD_FORMULAS } from '$lib/utils/antennaMath';
  import NearFarFieldScene from './NearFarFieldScene.svelte';
  import {
    NEAR_FAR_LIMITS,
    ZONE_LABELS,
    aperturePhaseErrorDeg,
    isElectricallyLarge,
    zoneAt,
    zoneBoundaries
  } from './NearFarFieldModel';

  let frequencyHz = $state<number>(NEAR_FAR_LIMITS.frequencyHz.default);
  let apertureM = $state<number>(NEAR_FAR_LIMITS.apertureM.default);
  let distanceM = $state<number>(NEAR_FAR_LIMITS.distanceM.default);

  const bounds = $derived(zoneBoundaries(frequencyHz, apertureM));
  const zone = $derived(zoneAt(distanceM, bounds));
  const large = $derived(isElectricallyLarge(bounds));
  const farFieldFormula = $derived(FAR_FIELD_FORMULAS[bounds.farFieldCondition]);

  const phaseError = $derived(aperturePhaseErrorDeg(distanceM, apertureM, bounds.wavelengthM));
  const phaseErrorLabel = $derived(
    phaseError === null
      ? 'Näherung gilt nicht'
      : phaseError < 0.1
        ? 'unter 0,1°'
        : `${formatLocaleNumber(phaseError, { maxFrac: phaseError < 10 ? 1 : 0 })}°`
  );
</script>

<WidgetFrame
  title="Nahfeld, Übergangszone und Fernfeld"
  description="Logarithmisches Abstandsband vor einer Antenne. Im reaktiven Nahfeld pendelt die Energie, im strahlenden Nahfeld sind die Wellenfronten gekrümmt, im Fernfeld fast eben. Drei Balken zeigen, ab wann der Abstand die Bedingungen 2·D²/λ, 2·λ und 2·D erfüllt; das Fernfeld beginnt beim größten Wert."
  interactive
  footnote="Die Krümmung der Wellenfronten ist überhöht. Grenzen nach Nikolova, Antenna Engineering, Lecture 3, Gl. 3.34 und 3.53 bis 3.55; für kleine Antennen gilt λ/2π als reaktive Grenze."
>
  <NearFarFieldScene {apertureM} bind:distanceM {bounds} />

  {#snippet dataTable()}
    <table>
      <caption>Zonengrenzen der Antenne bei den eingestellten Werten</caption>
      <tbody>
        <tr><th>Frequenz</th><td>{formatFrequency(frequencyHz, 2)}</td></tr>
        <tr><th>Wellenlänge λ</th><td>{formatWavelength(bounds.wavelengthM, 3)}</td></tr>
        <tr><th>Aperturdurchmesser D</th><td>{formatDistance(apertureM, 2)}</td></tr>
        <tr><th>D in Wellenlängen</th><td>{formatNumber(bounds.apertureInWavelengths, 2)} λ</td></tr>
        <tr><th>λ/2π</th><td>{formatDistance(bounds.lambdaOverTwoPiM, 3)}</td></tr>
        <tr><th>0,62·√(D³/λ)</th><td>{formatDistance(bounds.radiatingStartM, 3)}</td></tr>
        <tr><th>Fernfeld ab {farFieldFormula}</th><td>{formatDistance(bounds.farFieldStartM, 2)}</td></tr>
        <tr><th>Beobachtungsabstand d</th><td>{formatDistance(distanceM, 2)}</td></tr>
        <tr><th>Phasenfehler am Antennenrand bei d</th><td>{phaseErrorLabel}</td></tr>
        <tr><th>Zone bei d</th><td>{ZONE_LABELS[zone]}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Frequenz f"
      bind:value={frequencyHz}
      min={NEAR_FAR_LIMITS.frequencyHz.min}
      max={NEAR_FAR_LIMITS.frequencyHz.max}
      scale="log"
      format={(v) => formatFrequency(v, 2)}
      unitSymbol="Hz"
    />
    <Slider
      label="Aperturdurchmesser D"
      bind:value={apertureM}
      min={NEAR_FAR_LIMITS.apertureM.min}
      max={NEAR_FAR_LIMITS.apertureM.max}
      scale="log"
      format={(v) => formatDistance(v, 2)}
      unitSymbol="m"
    />
    <Slider
      label="Beobachtungsabstand d"
      bind:value={distanceM}
      min={NEAR_FAR_LIMITS.distanceM.min}
      max={NEAR_FAR_LIMITS.distanceM.max}
      scale="log"
      format={(v) => formatDistance(v, 2)}
      unitSymbol="m"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Fernfeld ab {farFieldFormula}"
      value={formatDistance(bounds.farFieldStartM, 2)}
      emphasis="hero"
      hint={large
        ? 'D größer als λ: Die Phasenfehler über der Antenne entscheiden'
        : 'D kleiner als λ: Der Abstand muss groß gegen λ sein'}
      copyable={false}
    />
    <ResultCard label="Zone bei d" value={ZONE_LABELS[zone]} copyable={false} />
    <ResultCard
      label="Reaktive Grenze"
      value={formatDistance(bounds.reactiveEndM, 3)}
      hint="größerer Wert aus λ/2π und 0,62·√(D³/λ)"
      copyable={false}
    />
    <ResultCard
      label="Phasenfehler am Antennenrand"
      value={phaseErrorLabel}
      hint={large ? 'bei 2·D²/λ sind es 22,5°' : 'bei kleinen Antennen nicht entscheidend'}
      copyable={false}
    />
    <ResultCard label="Wellenlänge λ = c/f" value={formatWavelength(bounds.wavelengthM, 3)} copyable={false} />
  {/snippet}
</WidgetFrame>
