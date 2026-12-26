<script lang="ts">
  /** Rechner für die Freiraumdämpfung zwischen zwei Antennen. */
  import FSPLChart from '$lib/components/charts/FSPLChart.svelte';
  import { shortFrequency, shortLength } from '$lib/components/plot';
  import { SPEED_OF_LIGHT } from '$lib/data/constants';
  import { calculateFSPL, frequencyToWavelength } from '$lib/utils/calculations';
  import { formatFixed, formatLocaleNumber, formatWavelength } from '$lib/utils/formatting';
  import CalculatorField from './CalculatorField.svelte';
  import CalculatorGroup from './CalculatorGroup.svelte';
  import CalculatorShell from './CalculatorShell.svelte';
  import CalculatorToggle from './CalculatorToggle.svelte';
  import PresetChips from './PresetChips.svelte';
  import { CalculatorState } from './calculatorState.svelte';
  import {
    DISTANCE_CHIPS,
    DISTANCE_MAX_M,
    DISTANCE_MIN_M,
    DISTANCE_UNIT_OPTIONS,
    FREQUENCY_CHIPS,
    FREQUENCY_MAX_HZ,
    FREQUENCY_MIN_HZ,
    FREQUENCY_UNIT_OPTIONS,
    FSPL_PARAMS,
    pickDistanceUnit,
    pickFrequencyUnit
  } from './fspl.svelte';

  const calc = new CalculatorState(FSPL_PARAMS);

  const fsplDb = $derived(calculateFSPL(calc.values.d, calc.values.f));
  const wavelengthM = $derived(frequencyToWavelength(calc.values.f));
</script>

<CalculatorShell
  href="/rechner/fspl/"
  state={calc}
  result={{
    label: 'Freiraumdämpfung',
    value: `${formatFixed(fsplDb, 2)} dB`,
    detail: `${shortFrequency(calc.values.f)} über ${shortLength(calc.values.d)}`
  }}
  readings={[
    { label: 'Wellenlänge', value: formatWavelength(wavelengthM) },
    { label: 'Bei doppelter Strecke', value: `${formatFixed(calculateFSPL(2 * calc.values.d, calc.values.f), 2)} dB` }
  ]}
  about="So viel Signal geht zwischen zwei Antennen allein durch die Ausbreitung verloren. Doppelte Strecke oder doppelte Frequenz kosten jeweils 6 dB. Hindernisse, Reflexionen und Atmosphäre sind nicht enthalten."
  formulas={[
    {
      text: 'L = 20 · lg(4π · d · f / c)',
      numbers: `= 20 · lg(4π · ${shortLength(calc.values.d)} · ${shortFrequency(calc.values.f)} / c) = ${formatFixed(fsplDb, 2)} dB`
    }
  ]}
  quantities={[
    { symbol: 'L', meaning: 'Freiraumdämpfung', value: `${formatFixed(fsplDb, 2)} dB` },
    { symbol: 'd', meaning: 'Distanz', value: shortLength(calc.values.d) },
    { symbol: 'f', meaning: 'Frequenz', value: shortFrequency(calc.values.f) },
    { symbol: 'c', meaning: 'Lichtgeschwindigkeit', value: `${formatLocaleNumber(SPEED_OF_LIGHT)} m/s` }
  ]}
  source="ITU-R P.525-4, gültig bei Sichtverbindung im Fernfeld"
>
  {#snippet presets()}
    <PresetChips
      label="Vorgaben Frequenz"
      title="Frequenz"
      presets={FREQUENCY_CHIPS}
      value={calc.values.f}
      onselect={(chip) => calc.apply({ f: chip.value })}
    />
    <PresetChips
      label="Vorgaben Distanz"
      title="Distanz"
      presets={DISTANCE_CHIPS}
      value={calc.values.d}
      onselect={(chip) => calc.apply({ d: chip.value })}
    />
  {/snippet}

  {#snippet inputs()}
    {#key calc.generation}
      <CalculatorGroup title="Strecke">
        <CalculatorField
          label="Frequenz"
          bind:value={calc.values.f}
          min={FREQUENCY_MIN_HZ}
          max={FREQUENCY_MAX_HZ}
          unit={FREQUENCY_UNIT_OPTIONS}
          pickUnit={pickFrequencyUnit}
          log
        />
        <CalculatorField
          label="Distanz"
          bind:value={calc.values.d}
          min={DISTANCE_MIN_M}
          max={DISTANCE_MAX_M}
          unit={DISTANCE_UNIT_OPTIONS}
          pickUnit={pickDistanceUnit}
          log
        />
      </CalculatorGroup>
    {/key}
    <CalculatorGroup title="Diagramm">
      <CalculatorToggle label="Vergleichskurven" bind:checked={calc.values.multi} />
    </CalculatorGroup>
  {/snippet}

  {#snippet chart()}
    <FSPLChart
      frequencyHz={calc.values.f}
      distanceM={calc.values.d}
      {fsplDb}
      showMultipleFrequencies={calc.values.multi}
      ondistancechange={(meters) => (calc.values.d = meters)}
    />
  {/snippet}
</CalculatorShell>
