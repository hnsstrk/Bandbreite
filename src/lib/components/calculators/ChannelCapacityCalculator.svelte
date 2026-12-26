<script lang="ts">
  /** Kanalkapazität nach Shannon-Hartley, daneben was übliche Modulationen davon nutzen. */
  import ShannonLimitChart from '$lib/components/charts/ShannonLimitChart.svelte';
  import { shortFrequency } from '$lib/components/plot';
  import { MODULATION_SCHEMES } from '$lib/data/constants';
  import { calculateShannonCapacity, calculateSpectralEfficiency, snrDbToLinear } from '$lib/utils/calculations';
  import { formatDataRate, formatFixed, formatPowerDb } from '$lib/utils/formatting';
  import CalculatorField from './CalculatorField.svelte';
  import CalculatorGroup from './CalculatorGroup.svelte';
  import CalculatorSection from './CalculatorSection.svelte';
  import CalculatorShell from './CalculatorShell.svelte';
  import PresetChips from './PresetChips.svelte';
  import { CalculatorState } from './calculatorState.svelte';
  import {
    BANDWIDTH_MAX_HZ,
    BANDWIDTH_MIN_HZ,
    BANDWIDTH_PRESETS,
    BANDWIDTH_UNIT_OPTIONS,
    CAPACITY_PARAMS,
    SNR_MAX_DB,
    SNR_MIN_DB,
    achievableModulation,
    practicalDataRate
  } from './channelCapacity.svelte';
  import { pickFrequencyUnit } from './fspl.svelte';

  const calc = new CalculatorState(CAPACITY_PARAMS);

  const snrLinear = $derived(snrDbToLinear(calc.values.snr));
  const capacity = $derived(formatDataRate(calculateShannonCapacity(calc.values.b, calc.values.snr)));
  const efficiency = $derived(calculateSpectralEfficiency(calc.values.snr));
  const modulation = $derived(achievableModulation(calc.values.snr));
</script>

<CalculatorShell
  href="/rechner/kanalkapazitaet/"
  state={calc}
  result={{
    label: 'Kapazität, höchstens',
    value: capacity,
    detail: `${shortFrequency(calc.values.b)} bei ${formatPowerDb(calc.values.snr)} Störabstand`
  }}
  readings={[
    { label: 'Spektrale Effizienz', value: `${formatFixed(efficiency, 2)} bit/s/Hz` },
    { label: 'Beste Modulation', value: modulation?.name ?? 'keine' },
    {
      label: 'Damit praktisch',
      value: modulation ? `rund ${formatDataRate(practicalDataRate(calc.values.b, modulation))}` : '—'
    }
  ]}
  notice={modulation ? undefined : 'Der Störabstand reicht ohne Fehlerschutz oder Spreizung nicht einmal für BPSK.'}
  about="Die Kapazität ist eine Obergrenze. Sie gilt für unbegrenzten Aufwand beim Fehlerschutz und beliebig lange Blöcke. Reale Systeme erreichen davon 60 bis 80 %. Bei hohem Störabstand bringen je 3 dB mehr rund 1 bit/s/Hz."
  formulas={[
    {
      text: 'C = B · log₂(1 + S/N)',
      numbers: `= ${shortFrequency(calc.values.b)} · log₂(1 + ${formatFixed(snrLinear, 1)}) = ${capacity}`
    }
  ]}
  quantities={[
    { symbol: 'C', meaning: 'Kanalkapazität', value: capacity },
    { symbol: 'B', meaning: 'Bandbreite', value: shortFrequency(calc.values.b) },
    { symbol: 'S/N', meaning: 'Störabstand als Verhältnis', value: formatFixed(snrLinear, 1) }
  ]}
  source="Shannon 1948"
>
  {#snippet presets()}
    <PresetChips
      label="Vorgaben Bandbreite"
      title="Bandbreite"
      presets={BANDWIDTH_PRESETS}
      value={calc.values.b}
      onselect={(chip) => calc.apply({ b: chip.value })}
    />
  {/snippet}

  {#snippet inputs()}
    {#key calc.generation}
      <CalculatorGroup title="Kanal">
        <CalculatorField
          label="Bandbreite"
          bind:value={calc.values.b}
          min={BANDWIDTH_MIN_HZ}
          max={BANDWIDTH_MAX_HZ}
          unit={BANDWIDTH_UNIT_OPTIONS}
          pickUnit={pickFrequencyUnit}
          log
        />
        <CalculatorField
          label="Störabstand"
          bind:value={calc.values.snr}
          min={SNR_MIN_DB}
          max={SNR_MAX_DB}
          step={0.5}
          unit="dB"
        />
      </CalculatorGroup>
    {/key}
  {/snippet}

  {#snippet chart()}
    <ShannonLimitChart
      snrDb={calc.values.snr}
      spectralEfficiency={efficiency}
      onsnrchange={(db) => (calc.values.snr = db)}
    />
  {/snippet}

  <CalculatorSection
    title="Modulationen im Vergleich"
    intro="Datenrate bei {shortFrequency(
      calc.values.b
    )} Bandbreite, mit Roll-off 0,25 und 80 % Protokolleffizienz, ohne Gewinn durch Fehlerschutz."
  >
    <div class="table-scroll">
      <table class="data-table">
        <thead>
          <tr>
            <th scope="col">Modulation</th><th scope="col">Bit je Symbol</th>
            <th scope="col">Störabstand ab</th><th scope="col">Datenrate</th><th scope="col">Erreichbar</th>
          </tr>
        </thead>
        <tbody>
          {#each MODULATION_SCHEMES as scheme (scheme.name)}
            <tr class:is-current={scheme === modulation}>
              <th scope="row">{scheme.name}</th>
              <td>{scheme.bitsPerSymbol}</td>
              <td>{formatPowerDb(scheme.requiredSnrDb)}</td>
              <td>{formatDataRate(practicalDataRate(calc.values.b, scheme))}</td>
              <td>{calc.values.snr >= scheme.requiredSnrDb ? 'ja' : 'nein'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </CalculatorSection>
</CalculatorShell>
