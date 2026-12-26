<script lang="ts">
  /** Gewinn, Keulenbreite und Fernfeld eines Parabolspiegels, dazu die Umkehrung zum Durchmesser. */
  import GainPatternChart from '$lib/components/charts/GainPatternChart.svelte';
  import { shortFrequency, shortLength } from '$lib/components/plot';
  import {
    FAR_FIELD_FORMULAS,
    dbiToDbd,
    effectiveApertureM2,
    farFieldCondition,
    farFieldDistanceM,
    gainLinearFromDbi,
    parabolicBeamwidthDeg,
    parabolicDiameterM,
    parabolicGainDbi,
    wavelengthM
  } from '$lib/utils/antennaMath';
  import { formatDistance, formatFixed, formatLocaleNumber, formatNumber } from '$lib/utils/formatting';
  import CalculatorField from './CalculatorField.svelte';
  import CalculatorGroup from './CalculatorGroup.svelte';
  import CalculatorSection from './CalculatorSection.svelte';
  import CalculatorShell from './CalculatorShell.svelte';
  import PresetChips from './PresetChips.svelte';
  import {
    ANTENNA_GAIN_PARAMS,
    ANTENNA_PRESETS,
    DIAMETER_MAX_M,
    DIAMETER_MIN_M,
    DIAMETER_UNITS,
    EFFICIENCY_MAX,
    EFFICIENCY_MIN,
    GAIN_FREQUENCY_MAX_HZ,
    GAIN_FREQUENCY_MIN_HZ,
    GAIN_FREQUENCY_PRESETS,
    GAIN_FREQUENCY_UNITS,
    TARGET_GAIN_MAX_DBI,
    TARGET_GAIN_MIN_DBI
  } from './antennaGain.svelte';
  import { CalculatorState } from './calculatorState.svelte';
  import { pickFrequencyUnit } from './fspl.svelte';

  /** Breiter als eine Halbkugel ergibt die Näherung keinen Sinn mehr. */
  const MAX_BEAMWIDTH_DEG = 180;
  const PERCENT = [{ id: 'prozent', symbol: '%', factor: 0.01 }];

  const calc = new CalculatorState(ANTENNA_GAIN_PARAMS);
  /** Eine Antenne gilt nur als gewählt, wenn alle drei Werte stimmen. */
  const antenna = $derived(
    ANTENNA_PRESETS.find(
      (entry) =>
        entry.diameterM === calc.values.d && entry.frequencyHz === calc.values.f && entry.efficiency === calc.values.eta
    )
  );

  const lambdaM = $derived(wavelengthM(calc.values.f));
  const gainDbi = $derived(parabolicGainDbi(calc.values.d, lambdaM, calc.values.eta));
  const beamwidthDeg = $derived(parabolicBeamwidthDeg(calc.values.d, lambdaM));
  const farFieldM = $derived(farFieldDistanceM(calc.values.d, lambdaM));
  const requiredM = $derived(parabolicDiameterM(calc.values.g, lambdaM, calc.values.eta));

  const gain = $derived(`${formatFixed(gainDbi, 1)} dBi`);
  const beamwidth = $derived(
    beamwidthDeg < MAX_BEAMWIDTH_DEG ? `${formatNumber(beamwidthDeg, beamwidthDeg < 0.2 ? 3 : 2)}°` : '—'
  );
  const diameter = $derived(formatDistance(calc.values.d, 2));
  const efficiency = $derived(formatLocaleNumber(calc.values.eta, { maxFrac: 2 }));

  function applyAntennaPreset(id: string) {
    const preset = ANTENNA_PRESETS.find((entry) => entry.id === id);
    if (preset) calc.apply({ d: preset.diameterM, f: preset.frequencyHz, eta: preset.efficiency });
  }
</script>

<CalculatorShell
  href="/rechner/antennengewinn/"
  state={calc}
  result={{
    label: 'Gewinn',
    value: gain,
    detail: `${formatFixed(dbiToDbd(gainDbi), 1)} dBd, in Hauptrichtung ${formatNumber(gainLinearFromDbi(gainDbi), gainDbi < 10 ? 2 : 0)}-fache Leistung gegenüber dem Kugelstrahler`
  }}
  readings={[
    { label: 'Halbwertsbreite', value: beamwidth },
    { label: 'Wirkfläche', value: `${formatNumber(effectiveApertureM2(gainDbi, lambdaM), 3)} m²` },
    { label: 'Fernfeld ab', value: formatDistance(farFieldM) }
  ]}
  notice={calc.values.d < lambdaM
    ? `Der Spiegel ist kleiner als die Wellenlänge von ${shortLength(lambdaM)}. Die Formeln gelten nur für Spiegel, die deutlich größer sind.`
    : undefined}
  about="Der Gewinn wächst mit der Fläche: Doppelter Durchmesser bringt 6 dB mehr, doppelte Frequenz ebenso. Zugleich halbiert sich die Halbwertsbreite, der Spiegel muss also genauer ausgerichtet werden. dBi zählt gegenüber dem Kugelstrahler, dBd gegenüber dem Halbwellendipol. Dazwischen liegen 2,15 dB."
  formulas={[
    {
      text: 'G = η · (π · D / λ)²',
      numbers: `= ${efficiency} · (π · ${diameter} / ${shortLength(lambdaM)})² = ${gain}`
    },
    { text: 'θ ≈ 70° · λ / D', numbers: `= 70° · ${shortLength(lambdaM)} / ${diameter} = ${beamwidth}` }
  ]}
  quantities={[
    { symbol: 'G', meaning: 'Gewinn gegenüber dem Kugelstrahler', value: gain },
    { symbol: 'η', meaning: 'Flächenwirkungsgrad', value: efficiency },
    {
      symbol: 'D',
      meaning: 'Spiegeldurchmesser',
      value: `${diameter} = ${formatNumber(calc.values.d / lambdaM, 1)} λ`
    },
    { symbol: 'λ', meaning: `Wellenlänge bei ${shortFrequency(calc.values.f)}`, value: shortLength(lambdaM) },
    { symbol: 'θ', meaning: 'Halbwertsbreite', value: beamwidth },
    {
      symbol: 'r',
      meaning: `Beginn des Fernfelds, ${FAR_FIELD_FORMULAS[farFieldCondition(calc.values.d, lambdaM)]}`,
      value: formatDistance(farFieldM)
    }
  ]}
  source="Balanis, Antenna Theory, Kapitel 15"
>
  {#snippet presets()}
    <PresetChips
      label="Vorgaben Antenne"
      title="Antenne"
      presets={ANTENNA_PRESETS}
      value={antenna ? calc.values.d : NaN}
      chosenId={antenna?.id}
      onselect={(chip) => applyAntennaPreset(chip.id)}
    />
    <PresetChips
      label="Vorgaben Frequenz"
      title="Frequenz"
      presets={GAIN_FREQUENCY_PRESETS}
      value={calc.values.f}
      onselect={(chip) => calc.apply({ f: chip.value })}
    />
  {/snippet}

  {#snippet inputs()}
    {#key calc.generation}
      <CalculatorGroup title="Spiegel">
        <CalculatorField
          label="Durchmesser"
          bind:value={calc.values.d}
          min={DIAMETER_MIN_M}
          max={DIAMETER_MAX_M}
          unit={DIAMETER_UNITS}
          log
        />
        <CalculatorField
          label="Frequenz"
          bind:value={calc.values.f}
          min={GAIN_FREQUENCY_MIN_HZ}
          max={GAIN_FREQUENCY_MAX_HZ}
          unit={GAIN_FREQUENCY_UNITS}
          pickUnit={pickFrequencyUnit}
          log
        />
        <CalculatorField
          label="Wirkungsgrad"
          bind:value={calc.values.eta}
          min={EFFICIENCY_MIN}
          max={EFFICIENCY_MAX}
          step={0.01}
          unit={PERCENT}
          hint="Abschattung, Überstrahlung und Fehler der Oberfläche"
        />
      </CalculatorGroup>
    {/key}
  {/snippet}

  {#snippet chart()}
    <GainPatternChart diameterM={calc.values.d} {gainDbi} {beamwidthDeg} />
  {/snippet}

  <CalculatorSection title="Wie groß muss der Spiegel sein?">
    {#snippet inputs()}
      {#key calc.generation}
        <CalculatorField
          label="Gewinn"
          bind:value={calc.values.g}
          min={TARGET_GAIN_MIN_DBI}
          max={TARGET_GAIN_MAX_DBI}
          step={0.5}
          unit="dBi"
          hint="{formatFixed(dbiToDbd(calc.values.g), 1)} dBd"
        />
      {/key}
    {/snippet}
    <p class="required">
      Nötig sind <strong>{formatDistance(requiredM, 2)}</strong> Durchmesser bei {shortFrequency(calc.values.f)} und Wirkungsgrad
      {efficiency}.
      {#if requiredM > DIAMETER_MAX_M}Das ist mehr als beim Radioteleskop Effelsberg mit 100 m.{/if}
      <span>D = (λ / π) · √(G / η)</span>
    </p>
  </CalculatorSection>
</CalculatorShell>

<style>
  .required {
    margin: 0;
    line-height: 1.75rem;
  }

  .required strong {
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
  }

  .required span {
    display: block;
    color: var(--color-ink-muted);
  }
</style>
