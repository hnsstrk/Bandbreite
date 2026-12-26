<script lang="ts">
  /** Doppler- und Pulsgrößen eines Radars. Die Formeln liegen in `$lib/utils/radar.ts`. */
  import MathText from '$lib/components/ui/MathText.svelte';
  import { formatDistance, formatFrequency, formatNumber } from '$lib/utils/formatting';
  import {
    calculateDopplerShift,
    calculateRangeResolution,
    calculateUnambiguousRange,
    calculateUnambiguousVelocity
  } from '$lib/utils/radar';
  import CalculatorField from './CalculatorField.svelte';
  import CalculatorSection from './CalculatorSection.svelte';

  interface Props {
    /** Sendefrequenz in Hz */
    frequencyHz: number;
    /** Wellenlänge in m */
    wavelengthM: number;
  }

  let { frequencyHz, wavelengthM }: Props = $props();

  /** Umrechnung km/h → m/s */
  const KMH_TO_MS = 1 / 3.6;
  const US_TO_S = 1e-6;

  /** Reglergrenzen */
  const VELOCITY_MAX_KMH = 1500;
  const PULSE_MIN_US = 0.01;
  const PULSE_MAX_US = 100;
  const PRF_MIN_HZ = 50;
  const PRF_MAX_HZ = 20000;

  let radialVelocityKmh = $state(100);
  let pulseWidthUs = $state(1);
  let prfHz = $state(1000);

  const unambiguousKmh = $derived(calculateUnambiguousVelocity(prfHz, wavelengthM) / KMH_TO_MS);
  const ambiguous = $derived(Math.abs(radialVelocityKmh) > unambiguousKmh);
  const rows = $derived([
    {
      name: 'Doppler-Verschiebung',
      formula: 'f_d = 2 · v · f / c',
      value: formatFrequency(Math.abs(calculateDopplerShift(radialVelocityKmh * KMH_TO_MS, frequencyHz)), 2)
    },
    {
      name: 'Entfernungsauflösung ohne Pulskompression',
      formula: 'ΔR = c · τ / 2',
      value: formatDistance(calculateRangeResolution(pulseWidthUs * US_TO_S))
    },
    {
      name: 'Eindeutige Reichweite',
      formula: 'R_u = c / (2 · PRF)',
      value: formatDistance(calculateUnambiguousRange(prfHz))
    },
    {
      name: 'Eindeutige Geschwindigkeit',
      formula: 'v_u = λ · PRF / 4',
      value: `±${formatNumber(unambiguousKmh, unambiguousKmh < 10 ? 1 : 0)} km/h`
    }
  ]);
</script>

<CalculatorSection title="Doppler und Puls">
  {#snippet inputs()}
    <CalculatorField
      label="Annäherung"
      bind:value={radialVelocityKmh}
      min={-VELOCITY_MAX_KMH}
      max={VELOCITY_MAX_KMH}
      step={1}
      unit="km/h"
      hint={radialVelocityKmh < 0 ? 'Das Ziel entfernt sich.' : undefined}
    />
    <CalculatorField label="Pulsdauer" bind:value={pulseWidthUs} min={PULSE_MIN_US} max={PULSE_MAX_US} unit="µs" log />
    <CalculatorField label="Pulsfolge" bind:value={prfHz} min={PRF_MIN_HZ} max={PRF_MAX_HZ} unit="Hz" log />
  {/snippet}

  <table class="data-table">
    <thead>
      <tr><th scope="col">Größe</th><th scope="col">Formel</th><th scope="col">Wert</th></tr>
    </thead>
    <tbody>
      {#each rows as row (row.name)}
        <tr>
          <th scope="row">{row.name}</th>
          <td><MathText text={row.formula} /></td>
          <td>{row.value}</td>
        </tr>
      {/each}
    </tbody>
  </table>
  {#if ambiguous}
    <p role="status">
      Das Ziel ist schneller als die eindeutige Geschwindigkeit. Das Radar zeigt einen falschen, kleineren Wert an. Eine
      höhere Pulsfolge hilft, verkürzt aber die eindeutige Reichweite.
    </p>
  {/if}
</CalculatorSection>

<style>
  p {
    margin: 0.75rem 0 0;
    line-height: 1.5rem;
  }
</style>
