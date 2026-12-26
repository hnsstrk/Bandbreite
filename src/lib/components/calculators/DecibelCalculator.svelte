<script lang="ts">
  /**
   * Pegelrechner: Leistung, dBm, dBW, Spannung und dBµV, dazu Verhältnisse und
   * eine Kette von Gewinnen und Verlusten.
   */
  import ChartFrame from '$lib/components/charts/ChartFrame.svelte';
  import LevelPlan from '$lib/components/charts/LevelPlan.svelte';
  import LevelPlanTable from '$lib/components/charts/LevelPlanTable.svelte';
  import { chainLevelSteps, describeLevels } from '$lib/components/charts/levelPlan';
  import { chainGainDb, chainLossDb, chainTotalDbm, dbmToDbuvOffset, levelsFromDbm } from '$lib/utils/decibel';
  import { formatFixed, formatPowerDb, formatPowerDbm, formatPowerWatts } from '$lib/utils/formatting';
  import CalculatorShell from './CalculatorShell.svelte';
  import DecibelInputs from './DecibelInputs.svelte';
  import DecibelMemoTable from './DecibelMemoTable.svelte';
  import PresetChips from './PresetChips.svelte';
  import { CalculatorState } from './calculatorState.svelte';
  import {
    CHAIN_REFERENCE_DBM,
    DECIBEL_PARAMS,
    LEVEL_PRESETS,
    RATIO_PRESETS,
    parseChain,
    voltageParts
  } from './decibelCalculatorLogic.svelte';

  const calc = new CalculatorState(DECIBEL_PARAMS);

  const impedanceOhm = $derived(Number(calc.values.z));
  const levels = $derived(levelsFromDbm(calc.values.l, impedanceOhm));
  const voltage = $derived(voltageParts(levels.volt));
  const voltageText = $derived(`${formatFixed(voltage.value, 2)} ${voltage.symbol}`);
  const stages = $derived(parseChain(calc.values.c));
  const steps = $derived(chainLevelSteps(stages));
  /** Der Startpegel ist kein Gewinn. */
  const changes = $derived(stages.slice(1));
</script>

<CalculatorShell
  href="/rechner/dezibel/"
  state={calc}
  result={{
    label: 'Pegel',
    value: formatPowerDbm(levels.dbm, 2),
    detail: `${formatPowerWatts(levels.watt)}, das sind ${voltageText} an ${formatFixed(impedanceOhm, 0)} Ω`
  }}
  readings={[
    { label: 'Bezogen auf 1 W', value: `${formatFixed(levels.dbw, 2)} dBW` },
    { label: 'Bezogen auf 1 µV', value: `${formatFixed(levels.dbuv, 2)} dBµV` },
    {
      label: 'Kette, Pegel am Empfänger',
      value: formatPowerDbm(chainTotalDbm(stages)),
      detail: `ab ${formatPowerDbm(stages[0].db)} am Sender`,
      marker: true,
      apart: true
    }
  ]}
  about="Ein Verhältnis in dB hat keine Einheit, ein Pegel schon: dBm zählt ab 1 mW, dBW ab 1 W, dBµV ab 1 µV. In einer Kette werden Gewinne und Verluste einfach addiert. Von der Impedanz hängen nur Spannung und dBµV ab."
  formulas={[
    {
      text: 'L = 10 · lg(P / 1 mW)',
      numbers: `= 10 · lg(${formatPowerWatts(levels.watt)} / 1 mW) = ${formatPowerDbm(levels.dbm, 2)}`
    },
    {
      text: 'L_U = L + 10 · lg(Z / 1 Ω) + 90',
      numbers: `= ${formatFixed(levels.dbm, 2)} + ${formatFixed(dbmToDbuvOffset(impedanceOhm), 2)} = ${formatFixed(levels.dbuv, 2)} dBµV`
    }
  ]}
  quantities={[
    { symbol: 'P', meaning: 'Leistung', value: formatPowerWatts(levels.watt) },
    { symbol: 'U', meaning: 'Spannung, Effektivwert', value: voltageText },
    { symbol: 'Z', meaning: 'Impedanz', value: `${formatFixed(impedanceOhm, 0)} Ω` },
    { symbol: 'L', meaning: 'Leistungspegel, bezogen auf 1 mW', value: formatPowerDbm(levels.dbm, 2) },
    { symbol: 'L_U', meaning: 'Spannungspegel, bezogen auf 1 µV', value: `${formatFixed(levels.dbuv, 2)} dBµV` }
  ]}
  source="ITU-R V.574-5"
>
  {#snippet presets()}
    <PresetChips
      label="Vorgaben Pegel"
      title="Pegel"
      presets={LEVEL_PRESETS}
      value={calc.values.l}
      onselect={(chip) => calc.apply({ l: chip.value })}
    />
    <PresetChips
      label="Vorgaben Verhältnis"
      title="Verhältnis"
      presets={RATIO_PRESETS}
      value={calc.values.r}
      onselect={(chip) => calc.apply({ r: chip.value })}
    />
  {/snippet}

  {#snippet inputs()}
    {#key calc.generation}<DecibelInputs bind:values={calc.values} />{/key}
  {/snippet}

  {#snippet chart()}
    <ChartFrame
      title="Kette: Pegel vom Sender bis zum Empfänger"
      level={2}
      description={describeLevels(steps, CHAIN_REFERENCE_DBM)}
      footnote="Gewinne {formatPowerDb(chainGainDb(changes), 1, true)}, Verluste {formatPowerDb(
        -chainLossDb(changes)
      )}. Die Empfindlichkeit von {formatPowerDbm(CHAIN_REFERENCE_DBM, 0)} ist ein typischer Wert."
    >
      <LevelPlan {steps} sensitivityDbm={CHAIN_REFERENCE_DBM} />
      {#snippet dataTable()}<LevelPlanTable {steps} />{/snippet}
    </ChartFrame>
  {/snippet}

  <DecibelMemoTable activeDb={calc.values.r} />
</CalculatorShell>
