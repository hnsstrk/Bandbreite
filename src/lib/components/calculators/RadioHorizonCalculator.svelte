<script lang="ts">
  /** Radiohorizont-Rechner: Wie weit sehen sich zwei Antennen über die gekrümmte Erde? */
  import HorizonSection from '$lib/components/charts/HorizonSection.svelte';
  import { shortLength } from '$lib/components/plot';
  import {
    EARTH_RADIUS_KM,
    K_FACTOR_MAX,
    K_FACTOR_MIN,
    horizonDistanceKm,
    horizonFactor,
    losDistanceKm
  } from '$lib/data/propagation';
  import { formatFixed, formatLocaleNumber } from '$lib/utils/formatting';
  import { safeDivide } from '$lib/utils/handlers';
  import CalculatorField from './CalculatorField.svelte';
  import CalculatorGroup from './CalculatorGroup.svelte';
  import CalculatorShell from './CalculatorShell.svelte';
  import PresetChips from './PresetChips.svelte';
  import { CalculatorState } from './calculatorState.svelte';
  import { pickDistanceUnit } from './fspl.svelte';
  import {
    HEIGHT_MAX_M,
    HEIGHT_MIN_M,
    HEIGHT_PRESETS,
    HEIGHT_UNITS,
    K_FACTOR_PRESETS,
    RADIO_HORIZON_PARAMS,
    refractionLabel
  } from './radioHorizon.svelte';

  const calc = new CalculatorState(RADIO_HORIZON_PARAMS);

  const horizon1Km = $derived(horizonDistanceKm(calc.values.h1, calc.values.k));
  const horizon2Km = $derived(horizonDistanceKm(calc.values.h2, calc.values.k));
  const totalKm = $derived(losDistanceKm(calc.values.h1, calc.values.h2, calc.values.k));
  const geometricKm = $derived(losDistanceKm(calc.values.h1, calc.values.h2, K_FACTOR_MIN));
  const gainPercent = $derived(safeDivide(totalKm - geometricKm, geometricKm, 0) * 100);
  const factor = $derived(formatFixed(horizonFactor(calc.values.k), 2));
  const km = (value: number) => `${formatFixed(value, 1)} km`;
</script>

<CalculatorShell
  href="/rechner/radiohorizont/"
  state={calc}
  result={{
    label: 'Sichtweite',
    value: km(totalKm),
    detail: `zwischen Antennen in ${shortLength(calc.values.h1)} und ${shortLength(calc.values.h2)} Höhe`
  }}
  readings={[
    { label: 'Horizont Antenne 1', value: km(horizon1Km) },
    { label: 'Horizont Antenne 2', value: km(horizon2Km) },
    { label: 'Ohne Brechung, k = 1', value: km(geometricKm) },
    { label: 'Gewinn durch Brechung', value: `${formatFixed(gainPercent, 1)} %` }
  ]}
  about="Die Luft wird nach oben dünner und krümmt den Funkstrahl leicht zur Erde hin. Man rechnet deshalb mit einem k-fach größeren Erdradius, dann bleibt der Strahl gerade. In der Standardatmosphäre ist k = 4/3, der Funkhorizont liegt rund 15 % weiter als der geometrische. Bei Inversionswetter wächst k. Im Extremfall führt eine Luftschicht den Strahl weit über den Horizont hinaus, dann gilt diese Rechnung nicht mehr."
  formulas={[
    {
      text: 'd = √(2 · k · R · h_1) + √(2 · k · R · h_2)',
      numbers: `= ${km(horizon1Km)} + ${km(horizon2Km)} = ${km(totalKm)}`
    },
    {
      text: `d_1 in km ≈ ${factor} · √(h_1 in m)`,
      numbers: `= ${factor} · √${formatLocaleNumber(calc.values.h1)} = ${km(horizon1Km)}`
    }
  ]}
  quantities={[
    { symbol: 'd', meaning: 'Sichtweite', value: km(totalKm) },
    { symbol: 'h_1', meaning: 'Höhe Antenne 1 über Grund', value: shortLength(calc.values.h1) },
    { symbol: 'h_2', meaning: 'Höhe Antenne 2 über Grund', value: shortLength(calc.values.h2) },
    { symbol: 'k', meaning: 'Faktor des Erdradius', value: formatFixed(calc.values.k, 2) },
    { symbol: 'R', meaning: 'Erdradius, Mittelwert', value: `${formatLocaleNumber(EARTH_RADIUS_KM)} km` }
  ]}
  source="ITU-R P.834-9, gültig ab VHF"
>
  {#snippet presets()}
    <PresetChips
      label="Vorgaben Antenne 1"
      title="Antenne 1"
      presets={HEIGHT_PRESETS}
      value={calc.values.h1}
      onselect={(chip) => calc.apply({ h1: chip.value })}
    />
    <PresetChips
      label="Vorgaben Antenne 2"
      title="Antenne 2"
      presets={HEIGHT_PRESETS}
      value={calc.values.h2}
      onselect={(chip) => calc.apply({ h2: chip.value })}
    />
    <PresetChips
      label="Vorgaben Brechung"
      title="Brechung"
      presets={K_FACTOR_PRESETS}
      value={calc.values.k}
      onselect={(chip) => calc.apply({ k: chip.value })}
    />
  {/snippet}

  {#snippet inputs()}
    {#key calc.generation}
      <CalculatorGroup title="Antennen">
        <CalculatorField
          label="Höhe 1"
          bind:value={calc.values.h1}
          min={HEIGHT_MIN_M}
          max={HEIGHT_MAX_M}
          unit={HEIGHT_UNITS}
          pickUnit={pickDistanceUnit}
          log
        />
        <CalculatorField
          label="Höhe 2"
          bind:value={calc.values.h2}
          min={HEIGHT_MIN_M}
          max={HEIGHT_MAX_M}
          unit={HEIGHT_UNITS}
          pickUnit={pickDistanceUnit}
          log
        />
      </CalculatorGroup>
      <CalculatorGroup title="Atmosphäre">
        <CalculatorField
          label="k-Faktor"
          bind:value={calc.values.k}
          min={K_FACTOR_MIN}
          max={K_FACTOR_MAX}
          step={0.01}
          unit=""
          hint={refractionLabel(calc.values.k)}
        />
      </CalculatorGroup>
    {/key}
  {/snippet}

  {#snippet chart()}
    <HorizonSection height1M={calc.values.h1} height2M={calc.values.h2} kFactor={calc.values.k} />
  {/snippet}
</CalculatorShell>
