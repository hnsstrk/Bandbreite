/** Wetterauswahl des Link-Budgets: ein Niederschlag, übernommen in die gemeinsamen Atmosphärenwerte. */

import {
  FOG_PRESETS,
  RAIN_PRESETS,
  SNOW_PRESETS
} from '$lib/components/converters/atmosphericInputsLogic.svelte';
import type { AllConditions } from '$lib/stores/atmosphericParameters.svelte';
import { shortNumber } from '$lib/components/plot/format';
import { formatFixed } from '$lib/utils/formatting';

export interface WeatherOption {
  value: string;
  label: string;
  rainRateMmH: number;
  fogDensityGM3: number;
  snowRateMmH: number;
}

const DRY = { rainRateMmH: 0, fogDensityGM3: 0, snowRateMmH: 0 };
const KELVIN_OFFSET = 273.15;

export const WEATHER_OPTIONS: WeatherOption[] = [
  { value: 'dry', label: 'Kein Niederschlag', ...DRY },
  ...RAIN_PRESETS.filter((preset) => preset.value > 0).map((preset) => ({
    ...DRY,
    value: `rain-${preset.id}`,
    label: `Regen, ${preset.label.toLowerCase()} (${shortNumber(preset.value)} mm/h)`,
    rainRateMmH: preset.value
  })),
  ...FOG_PRESETS.filter((preset) => preset.value > 0).map((preset) => ({
    ...DRY,
    value: `fog-${preset.id}`,
    label: `Nebel, ${preset.label.toLowerCase()} (${shortNumber(preset.value)} g/m³)`,
    fogDensityGM3: preset.value
  })),
  ...SNOW_PRESETS.filter((preset) => preset.value > 0).map((preset) => ({
    ...DRY,
    value: `snow-${preset.id}`,
    label: `Schnee, ${preset.label.toLowerCase()} (${shortNumber(preset.value)} mm/h)`,
    snowRateMmH: preset.value
  }))
];

/** Kennung für Werte, die auf der Dämpfungsseite frei eingestellt wurden */
export const CUSTOM_WEATHER = 'custom';

export function weatherOf(conditions: AllConditions): string {
  const match = WEATHER_OPTIONS.find(
    (option) =>
      option.rainRateMmH === conditions.rainRateMmH &&
      option.fogDensityGM3 === conditions.fogDensityGM3 &&
      option.snowRateMmH === conditions.snowRateMmH
  );
  return match?.value ?? CUSTOM_WEATHER;
}

/** Luftwerte in einem Satz, z. B. „15 °C, 1.013 hPa, 7,5 g/m³ Wasserdampf" */
export function describeAir(conditions: AllConditions): string {
  const celsius = formatFixed(conditions.temperatureK - KELVIN_OFFSET, 0);
  return `${celsius} °C, ${formatFixed(conditions.pressureHpa, 0, false)} hPa, ${shortNumber(conditions.waterVaporDensity)} g/m³ Wasserdampf`;
}
