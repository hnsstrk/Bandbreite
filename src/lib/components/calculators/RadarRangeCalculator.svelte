<script lang="ts">
  /** Radar-Reichweite nach der Radargleichung (MIT Lincoln Laboratory), dazu Echo, Doppler und Puls. */
  import ChartFrame from '$lib/components/charts/ChartFrame.svelte';
  import RadarRangeChart from '$lib/components/charts/RadarRangeChart.svelte';
  import { DOUBLING_POWER_FACTOR } from '$lib/components/charts/radarRangeData';
  import { shortFrequency, shortLength } from '$lib/components/plot';
  import { formatSquareMeters } from '$lib/components/widgets/RcsComparisonModel';
  import { getDistanceFactor } from '$lib/data/units';
  import { gainLinearFromDbi } from '$lib/utils/antennaMath';
  import { frequencyToWavelength } from '$lib/utils/calculations';
  import { dbmToWatt } from '$lib/utils/conversions';
  import { dbToPowerRatio } from '$lib/utils/decibel';
  import {
    formatDistance,
    formatFixed,
    formatLocaleNumber,
    formatNumber,
    formatPowerDb,
    formatPowerDbm,
    formatPowerWatts
  } from '$lib/utils/formatting';
  import { calculateRadarMaxRange, calculateRadarReceivedPowerDbm } from '$lib/utils/radar';
  import CalculatorSection from './CalculatorSection.svelte';
  import CalculatorShell from './CalculatorShell.svelte';
  import PresetChips from './PresetChips.svelte';
  import RadarPulseParameters from './RadarPulseParameters.svelte';
  import RadarRangeInputs from './RadarRangeInputs.svelte';
  import { CalculatorState } from './calculatorState.svelte';
  import {
    POWER_SAMPLE_RANGES_M,
    RADAR_FREQUENCY_PRESETS,
    RADAR_PARAMS,
    RCS_PRESETS,
    TX_POWER_MAX_W,
    TX_POWER_MIN_W
  } from './radarRange.svelte';

  /** Leistungen der Wertetabelle in Watt */
  const TABLE_POWERS_W = [1e-3, 1, 1e3, 1e6];

  const calc = new CalculatorState(RADAR_PARAMS);
  let chosenTarget = $state<string | null>(null);

  const wavelengthM = $derived(frequencyToWavelength(calc.values.f));
  const paramsFor = $derived((txPowerW: number, rcsM2: number) => ({
    txPowerW,
    antennaGainDbi: calc.values.g,
    wavelengthM,
    rcsM2,
    systemLossDb: calc.values.l
  }));
  const rangeAt = $derived((watts: number, rcs: number) =>
    calculateRadarMaxRange(paramsFor(watts, rcs), calc.values.smin)
  );
  const rangeM = $derived(rangeAt(calc.values.pt, calc.values.rcs));

  const range = $derived(shortLength(rangeM));
  const power = $derived(formatPowerWatts(calc.values.pt));
  const target = $derived(formatSquareMeters(calc.values.rcs));
  const echoes = $derived(
    POWER_SAMPLE_RANGES_M.map((distance) => {
      const dbm = calculateRadarReceivedPowerDbm(paramsFor(calc.values.pt, calc.values.rcs), distance);
      return { distance, dbm, detectable: dbm >= calc.values.smin };
    })
  );
</script>

<CalculatorShell
  href="/rechner/radar/"
  state={calc}
  result={{
    label: 'Maximale Reichweite',
    value: range,
    detail: `${formatNumber(rangeM / getDistanceFactor('nmi'), 1)} Seemeilen für ein Ziel mit ${target} bei ${shortFrequency(calc.values.f)}`
  }}
  readings={[
    { label: 'Für doppelte Reichweite', value: formatPowerWatts(calc.values.pt * DOUBLING_POWER_FACTOR) },
    { label: 'Wellenlänge', value: shortLength(wavelengthM) }
  ]}
  about="Das Echo fällt mit der vierten Potenz der Entfernung, weil das Signal die Strecke zweimal zurücklegt. Doppelte Reichweite braucht deshalb die 16-fache Sendeleistung, und ein um 10 dB besserer Empfänger bringt nur den Faktor 1,78. Gerechnet ist der freie Raum ohne Störechos."
  formulas={[
    {
      text: 'R_max = ⁴√(P_t · G² · λ² · σ / ((4π)³ · P_min · L))',
      numbers: `= ⁴√(${power} · ${formatNumber(gainLinearFromDbi(calc.values.g), 0)}² · (${shortLength(wavelengthM)})² · ${target} / ((4π)³ · ${formatPowerWatts(dbmToWatt(calc.values.smin))} · ${formatNumber(dbToPowerRatio(calc.values.l), 1)})) = ${range}`
    },
    { text: 'P_r = P_t · G² · λ² · σ / ((4π)³ · R⁴ · L)' }
  ]}
  quantities={[
    { symbol: 'R_max', meaning: 'Maximale Reichweite', value: range },
    { symbol: 'P_t', meaning: 'Sendeleistung', value: power },
    { symbol: 'G', meaning: 'Antennengewinn', value: `${formatLocaleNumber(calc.values.g, { maxFrac: 1 })} dBi` },
    { symbol: 'λ', meaning: 'Wellenlänge', value: shortLength(wavelengthM) },
    { symbol: 'σ', meaning: 'Radarquerschnitt', value: target },
    { symbol: 'P_min', meaning: 'Empfindlichkeit', value: formatPowerDbm(calc.values.smin, 0) },
    { symbol: 'L', meaning: 'Systemverluste', value: formatPowerDb(calc.values.l) },
    { symbol: 'P_r', meaning: 'Leistung des Echos aus der Entfernung R', value: 'Tabelle „Echo“' }
  ]}
  source="MIT Lincoln Laboratory, Introduction to Radar Systems, „The Radar Equation“, Folie 10"
>
  {#snippet presets()}
    <PresetChips
      label="Vorgaben Frequenz"
      title="Band"
      presets={RADAR_FREQUENCY_PRESETS}
      value={calc.values.f}
      onselect={(chip) => calc.apply({ f: chip.value })}
    />
    <PresetChips
      label="Vorgaben Ziel"
      title="Ziel"
      presets={RCS_PRESETS}
      value={calc.values.rcs}
      chosenId={chosenTarget}
      onselect={(chip) => {
        calc.apply({ rcs: chip.value });
        chosenTarget = chip.id;
      }}
    />
  {/snippet}

  {#snippet inputs()}
    {#key calc.generation}<RadarRangeInputs bind:values={calc.values} />{/key}
  {/snippet}

  {#snippet chart()}
    <ChartFrame
      interactive
      description="Maximale Reichweite über der Sendeleistung, beide Achsen logarithmisch. Mit {power} sind es {range} für ein Ziel mit {target}. Graue Geraden zeigen andere Radarquerschnitte."
      footnote="Die Geraden steigen flach: 16-fache Leistung verdoppelt die Reichweite."
    >
      <RadarRangeChart
        txPowerW={calc.values.pt}
        rcsM2={calc.values.rcs}
        {rangeAt}
        powerRange={[TX_POWER_MIN_W, TX_POWER_MAX_W]}
        onpowerchange={(watts) => (calc.values.pt = watts)}
      />
      {#snippet dataTable()}
        <table>
          <caption>Maximale Reichweite nach Sendeleistung</caption>
          <thead>
            <tr><th scope="col">Sendeleistung</th><th scope="col">Reichweite bei {target}</th></tr>
          </thead>
          <tbody>
            {#each TABLE_POWERS_W as watts (watts)}
              <tr>
                <th scope="row">{formatPowerWatts(watts)}</th>
                <td>{shortLength(rangeAt(watts, calc.values.rcs))}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      {/snippet}
    </ChartFrame>
  {/snippet}

  <CalculatorSection
    title="Echo"
    intro="Empfangene Leistung nach Entfernung des Ziels. Erkennbar ist es ab {formatPowerDbm(calc.values.smin, 0)}."
  >
    <table class="data-table">
      <thead>
        <tr><th scope="col">Entfernung</th><th scope="col">Echo</th><th scope="col">Erkennbar</th></tr>
      </thead>
      <tbody>
        {#each echoes as echo (echo.distance)}
          <tr>
            <th scope="row">{formatDistance(echo.distance, 0)}</th>
            <td>{formatFixed(echo.dbm, 1)} dBm</td>
            <td>{echo.detectable ? 'ja' : 'zu schwach'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    <p class="examples">
      Üblich sind: Flugsicherung im L- und S-Band 200 bis 400 km, Wetterradar im C-Band 200 km, Schiffsradar im X-Band
      50 bis 100 km, Kfz-Radar bei 77 GHz 200 m.
    </p>
  </CalculatorSection>
  <RadarPulseParameters frequencyHz={calc.values.f} {wavelengthM} />
</CalculatorShell>

<style>
  .examples {
    margin: 0.75rem 0 0;
    line-height: 1.5rem;
    color: var(--color-ink-muted);
  }
</style>
