<script lang="ts">
  /**
   * Fresnel-Zone und Hindernis: Geländeschnitt einer Funkstrecke mit gleich hohen
   * Antennen, 60-%-Regel und Beugung an einer Kante. Gerechnet wird in
   * `FresnelModel.ts`, gezeichnet mit demselben Baustein wie im Rechner.
   */
  import FresnelSection from '$lib/components/charts/FresnelSection.svelte';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import { formatDistance, formatFixed, formatFrequency, formatPowerDb } from '$lib/utils/formatting';
  import { clamp } from '$lib/utils/handlers';
  import { FRESNEL_LIMITS, computeFresnelPath, describeClearance } from './FresnelModel';

  let distanceM = $state<number>(FRESNEL_LIMITS.distanceM.default);
  let frequencyHz = $state<number>(FRESNEL_LIMITS.frequencyHz.default);
  let obstaclePosition = $state<number>(FRESNEL_LIMITS.obstaclePosition.default);
  let obstacleHeightM = $state<number>(FRESNEL_LIMITS.obstacleHeightM.default);
  let antennaHeightM = $state<number>(FRESNEL_LIMITS.antennaHeightM.default);

  const path = $derived(computeFresnelPath(distanceM, frequencyHz, obstaclePosition, obstacleHeightM, antennaHeightM));
  const verdict = $derived(describeClearance(path.tightest));
  const freeShare = $derived(`${formatFixed(Math.max(0, path.tightest.clearance.clearanceFraction) * 100, 0)} %`);

  function handleObstacleChange(atM: number) {
    const { min, max } = FRESNEL_LIMITS.obstaclePosition;
    obstaclePosition = clamp(atM / distanceM, min, max);
  }
</script>

<WidgetFrame
  title="Fresnel-Zone und Hindernis"
  interactive
  description="Geländeschnitt einer Funkstrecke: erste Fresnel-Zone um die Sichtlinie zwischen zwei Antennen, darunter der gewölbte Boden mit einem Hindernis. {verdict.title}. {verdict.text}"
  footnote="60 % der ersten Zone müssen frei bleiben (ITU-R P.530). Der Boden wölbt sich mit 4/3 des Erdradius, Höhen sind stark überhöht. Die Beugung gilt für eine einzelne scharfe Kante (ITU-R P.526)."
>
  <FresnelSection {path} {antennaHeightM} {obstacleHeightM} onobstaclechange={handleObstacleChange} />

  {#snippet dataTable()}
    <table>
      <caption>Werte der Strecke</caption>
      <tbody>
        <tr><th scope="row">Radius der 1. Zone am Hindernis</th><td>{formatFixed(path.clearance.radiusM, 2)} m</td></tr>
        <tr><th scope="row">Radius in Streckenmitte</th><td>{formatFixed(path.midRadiusM, 2)} m</td></tr>
        <tr><th scope="row">Erdbuckel am Hindernis</th><td>{formatFixed(path.bulgeM, 2)} m</td></tr>
        <tr><th scope="row">Frei an der engsten Stelle</th><td>{freeShare} des Radius</td></tr>
        <tr><th scope="row">Beugung am Hindernis</th><td>{formatPowerDb(path.clearance.lossDb)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Streckenlänge"
      bind:value={distanceM}
      min={FRESNEL_LIMITS.distanceM.min}
      max={FRESNEL_LIMITS.distanceM.max}
      scale="log"
      format={(v) => formatDistance(v, 1)}
    />
    <Slider
      label="Frequenz"
      bind:value={frequencyHz}
      min={FRESNEL_LIMITS.frequencyHz.min}
      max={FRESNEL_LIMITS.frequencyHz.max}
      scale="log"
      format={(v) => formatFrequency(v, 2)}
    />
    <Slider
      label="Antennenhöhe (beide)"
      bind:value={antennaHeightM}
      min={FRESNEL_LIMITS.antennaHeightM.min}
      max={FRESNEL_LIMITS.antennaHeightM.max}
      step={1}
      format={(v) => formatDistance(v, 0)}
    />
    <Slider
      label="Hindernishöhe"
      bind:value={obstacleHeightM}
      min={FRESNEL_LIMITS.obstacleHeightM.min}
      max={FRESNEL_LIMITS.obstacleHeightM.max}
      step={1}
      format={(v) => formatDistance(v, 0)}
    />
    <Slider
      label="Lage des Hindernisses"
      bind:value={obstaclePosition}
      min={FRESNEL_LIMITS.obstaclePosition.min}
      max={FRESNEL_LIMITS.obstaclePosition.max}
      step={0.01}
      format={(v) => `${formatFixed(v * 100, 0)} % der Strecke`}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label={verdict.title}
      value="{freeShare} frei"
      secondary={verdict.text}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard label="1. Zone am Hindernis" value="{formatFixed(path.clearance.radiusM, 2)} m" copyable={false} />
    <ResultCard label="Beugung am Hindernis" value={formatPowerDb(path.clearance.lossDb)} copyable={false} />
  {/snippet}
</WidgetFrame>
