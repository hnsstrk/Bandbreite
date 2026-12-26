<script lang="ts">
  /** Atmosphäre im Link-Budget: an oder aus, Pfadart, Höhenwinkel und Wetter. */
  import { atmosphericParameters } from '$lib/stores/atmosphericParameters.svelte';
  import { formatPowerDb } from '$lib/utils/formatting';
  import CalculatorChoice from './CalculatorChoice.svelte';
  import CalculatorField from './CalculatorField.svelte';
  import CalculatorToggle from './CalculatorToggle.svelte';
  import { ELEVATION_MAX_DEG, ELEVATION_MIN_DEG, PATH_TYPE_OPTIONS } from './linkBudget.svelte';
  import { CUSTOM_WEATHER, WEATHER_OPTIONS, describeAir, weatherOf } from './linkWeather';

  interface Props {
    enabled: boolean;
    path: string;
    elevationDeg: number;
    lossDb: number;
  }

  let { enabled = $bindable(), path = $bindable(), elevationDeg = $bindable(), lossDb }: Props = $props();

  const conditions = $derived(atmosphericParameters.allConditions);
  const weather = $derived(weatherOf(conditions));
  const options = $derived(
    weather === CUSTOM_WEATHER
      ? [...WEATHER_OPTIONS, { value: CUSTOM_WEATHER, label: 'Eigene Werte' }]
      : WEATHER_OPTIONS
  );

  function handleWeatherChange(value: string) {
    const option = WEATHER_OPTIONS.find((entry) => entry.value === value);
    if (!option) return;
    atmosphericParameters.setRainRateMmH(option.rainRateMmH);
    atmosphericParameters.setFogDensityGM3(option.fogDensityGM3);
    atmosphericParameters.setSnowRateMmH(option.snowRateMmH);
  }
</script>

<CalculatorToggle
  label="Atmosphäre einrechnen"
  bind:checked={enabled}
  readout={enabled ? formatPowerDb(lossDb) : undefined}
/>
{#if enabled}
  <CalculatorChoice label="Pfadart" bind:value={path} options={PATH_TYPE_OPTIONS} />
  {#if path === 'earth-space'}
    <CalculatorField
      label="Elevation"
      bind:value={elevationDeg}
      min={ELEVATION_MIN_DEG}
      max={ELEVATION_MAX_DEG}
      step={1}
      unit="°"
    />
  {/if}
  <CalculatorChoice label="Wetter" value={weather} {options} onchange={handleWeatherChange} />
  <p>
    Luft: {describeAir(conditions)}. <a href="/wissen/wellenausbreitung/daempfung/">Luftwerte ändern</a>
  </p>
{/if}

<style>
  p {
    margin: 0.125rem 0 0.25rem;
    font-size: var(--font-size-xs);
    line-height: 1rem;
    color: var(--color-ink-muted);
  }

  a {
    color: var(--color-brand);
  }
</style>
