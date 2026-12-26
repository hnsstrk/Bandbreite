<script lang="ts">
  /**
   * Regler für Luft (ITU-R P.676) und Niederschlag (P.838, P.840). Sie schreiben
   * direkt in den gemeinsamen Speicher `atmosphericParameters`; alle sichtbaren
   * Diagramme folgen sofort. Die Felder fügen sich in das Raster des Rahmens ein.
   */
  import Button from '$lib/components/ui/Button.svelte';
  import NumberInput from '$lib/components/ui/NumberInput.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { atmosphericParameters as air, type Polarization } from '$lib/stores/atmosphericParameters.svelte';
  import {
    FOG_MAX_GM3,
    FOG_MIN_GM3,
    FOG_PRESETS,
    POLARIZATION_OPTIONS,
    PRESSURE_MAX_HPA,
    PRESSURE_MIN_HPA,
    RAIN_MAX_MMH,
    RAIN_MIN_MMH,
    RAIN_PRESETS,
    SNOW_MAX_MMH,
    SNOW_MIN_MMH,
    SNOW_PRESETS,
    TEMPERATURE_MAX_C,
    TEMPERATURE_MIN_C,
    WATER_VAPOR_MAX,
    WATER_VAPOR_MIN
  } from './atmosphericInputsLogic.svelte';

  const DENSITY = [{ id: 'gm3', symbol: 'g/m³', factor: 1 }];
  const RATE = [{ id: 'mmh', symbol: 'mm/h', factor: 1 }];
</script>

<NumberInput
  label="Regen"
  bind:value={() => air.rainRateMmH, (value) => air.setRainRateMmH(value)}
  units={RATE}
  min={RAIN_MIN_MMH}
  max={RAIN_MAX_MMH}
  step={0.5}
  slider
  presets={RAIN_PRESETS}
/>
{#if air.rainRateMmH > 0}
  <Select
    label="Polarisation"
    value={air.polarization}
    options={POLARIZATION_OPTIONS}
    onchange={(value) => air.setPolarization(value as Polarization)}
    hint="Regen dämpft horizontal stärker als vertikal."
  />
{/if}
<NumberInput
  label="Nebel"
  bind:value={() => air.fogDensityGM3, (value) => air.setFogDensityGM3(value)}
  units={DENSITY}
  min={FOG_MIN_GM3}
  max={FOG_MAX_GM3}
  step={0.01}
  slider
  presets={FOG_PRESETS}
/>
<NumberInput
  label="Schnee als Wasser"
  bind:value={() => air.snowRateMmH, (value) => air.setSnowRateMmH(value)}
  units={RATE}
  min={SNOW_MIN_MMH}
  max={SNOW_MAX_MMH}
  step={0.5}
  slider
  presets={SNOW_PRESETS}
/>
<NumberInput
  label="Wasserdampf"
  bind:value={() => air.waterVaporDensity, (value) => air.setWaterVaporDensity(value)}
  units={DENSITY}
  min={WATER_VAPOR_MIN}
  max={WATER_VAPOR_MAX}
  step={0.5}
  slider
/>
<NumberInput
  label="Temperatur"
  bind:value={() => air.temperatureCelsius, (value) => air.setTemperatureCelsius(value)}
  units={[{ id: 'c', symbol: '°C', factor: 1 }]}
  min={TEMPERATURE_MIN_C}
  max={TEMPERATURE_MAX_C}
  step={1}
  slider
/>
<NumberInput
  label="Luftdruck"
  bind:value={() => air.pressureHpa, (value) => air.setPressureHpa(value)}
  units={[{ id: 'hpa', symbol: 'hPa', factor: 1 }]}
  min={PRESSURE_MIN_HPA}
  max={PRESSURE_MAX_HPA}
  step={1}
  slider
/>
<div>
  <Button size="sm" icon="reset" onclick={() => air.reset()}>Zurücksetzen</Button>
</div>
