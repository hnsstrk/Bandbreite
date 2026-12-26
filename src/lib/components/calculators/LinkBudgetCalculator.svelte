<script lang="ts">
  /** Link-Budget: Reicht das Signal vom Sender bis zum Empfänger? */
  import ChartFrame from '$lib/components/charts/ChartFrame.svelte';
  import LevelPlan from '$lib/components/charts/LevelPlan.svelte';
  import LevelPlanTable from '$lib/components/charts/LevelPlanTable.svelte';
  import { describeLevels, linkLevelSteps, signedDb } from '$lib/components/charts/levelPlan';
  import { shortFrequency, shortLength } from '$lib/components/plot';
  import { atmosphericParameters } from '$lib/stores/atmosphericParameters.svelte';
  import { dbmToWatt } from '$lib/utils/conversions';
  import { formatFixed, formatPowerDb, formatPowerDbm, formatPowerWatts } from '$lib/utils/formatting';
  import CalculatorShell from './CalculatorShell.svelte';
  import LinkBudgetInputs from './LinkBudgetInputs.svelte';
  import PresetChips from './PresetChips.svelte';
  import { CalculatorState } from './calculatorState.svelte';
  import { LINK_BUDGET_PARAMS, LINK_PRESETS, isFreeSpaceModelValid, presetParams } from './linkBudget.svelte';
  import { linkBalance, linkNotice, linkVerdict } from './linkBudgetBalance';

  const calc = new CalculatorState(LINK_BUDGET_PARAMS);
  const presetChips = LINK_PRESETS.map((preset, index) => ({ id: preset.name, label: preset.name, value: index }));

  const params = $derived(calc.values);
  const balance = $derived(linkBalance(params, atmosphericParameters.allConditions));
  const steps = $derived(linkLevelSteps(balance));
  /** Unterhalb einer Wellenlänge stehen Striche statt falscher Zahlen. */
  const valid = $derived(isFreeSpaceModelValid(params.d, params.f));
  const activePreset = $derived(LINK_PRESETS.findIndex((preset) => calc.matches(presetParams(preset))));

  /** Zahl in einer Formelzeile; negative in Klammern */
  const term = (value: number) => (value < 0 ? `(${formatFixed(value, 1)})` : formatFixed(value, 1));
</script>

<CalculatorShell
  href="/rechner/link-budget/"
  state={calc}
  result={{ label: 'Systemreserve', value: valid ? `${signedDb(balance.systemMarginDb)} dB` : '—' }}
  verdict={linkVerdict(params, balance)}
  readings={[
    { label: 'EIRP', value: formatPowerDbm(balance.eirpDbm), detail: formatPowerWatts(dbmToWatt(balance.eirpDbm)) },
    { label: 'Streckendämpfung', value: valid ? formatPowerDb(balance.totalPathLossDb) : '—' },
    {
      label: 'Empfangspegel',
      value: valid ? formatPowerDbm(balance.receivedPowerDbm) : '—',
      detail: valid ? formatPowerWatts(dbmToWatt(balance.receivedPowerDbm)) : undefined,
      marker: true
    }
  ]}
  notice={linkNotice(params)}
  about="Das Link-Budget zählt alle Gewinne und Verluste vom Sender bis zum Empfänger zusammen. Bleibt nach Abzug der Schwundreserve mehr übrig, als der Empfänger braucht, trägt die Strecke."
  formulas={[
    {
      text: 'P_RX = P_TX − L_TX + G_TX − L_Pfad + G_RX − L_RX',
      numbers: `= ${formatFixed(params.pt, 1)} − ${term(params.lt)} + ${term(params.gt)} − ${term(balance.totalPathLossDb)} + ${term(params.gr)} − ${term(params.lr)} = ${formatPowerDbm(balance.receivedPowerDbm)}`
    },
    {
      text: 'M_Sys = P_RX − S_RX − M_Schwund',
      numbers: `= ${formatFixed(balance.receivedPowerDbm, 1)} − ${term(params.s)} − ${term(params.fade)} = ${formatPowerDb(balance.systemMarginDb)}`
    },
    {
      text: 'L_Pfad = 20 · lg(4π · d · f / c) + L_Atm + L_Sonst',
      numbers: `= ${formatFixed(balance.fsplDb, 1)} + ${term(balance.atmosphericLossDb)} + ${term(params.misc)} = ${formatPowerDb(balance.totalPathLossDb)}`
    }
  ]}
  quantities={[
    { symbol: 'P_TX', meaning: 'Sendeleistung', value: formatPowerDbm(params.pt) },
    {
      symbol: 'L_TX, L_RX',
      meaning: 'Verluste in Kabel und Steckern',
      value: `${formatPowerDb(params.lt)}, ${formatPowerDb(params.lr)}`
    },
    {
      symbol: 'G_TX, G_RX',
      meaning: 'Antennengewinne, bezogen auf den Kugelstrahler',
      value: `${formatPowerDb(params.gt)}i, ${formatPowerDb(params.gr)}i`
    },
    { symbol: 'L_Pfad', meaning: 'Streckendämpfung', value: formatPowerDb(balance.totalPathLossDb) },
    { symbol: 'd', meaning: 'Distanz', value: shortLength(params.d) },
    { symbol: 'f', meaning: 'Frequenz', value: shortFrequency(params.f) },
    { symbol: 'S_RX', meaning: 'Empfindlichkeit, der kleinste auswertbare Pegel', value: formatPowerDbm(params.s) },
    { symbol: 'M_Schwund', meaning: 'Schwundreserve für Mehrwege und Wetter', value: formatPowerDb(params.fade) },
    { symbol: 'M_Sys', meaning: 'Systemreserve', value: formatPowerDb(balance.systemMarginDb) }
  ]}
  source="ITU-R P.525-4 und P.341-7; Atmosphäre nach P.676-13, P.838-3 und P.840"
>
  {#snippet presets()}
    <PresetChips
      label="Vorgaben"
      title="Vorgaben"
      presets={presetChips}
      value={activePreset}
      onselect={(chip) => calc.apply(presetParams(LINK_PRESETS[chip.value]))}
    />
  {/snippet}

  {#snippet inputs()}
    {#key calc.generation}
      <LinkBudgetInputs bind:values={calc.values} atmosphericLossDb={balance.atmosphericLossDb} />
    {/key}
  {/snippet}

  {#snippet chart()}
    <ChartFrame description={describeLevels(steps, params.s, params.fade)}>
      <LevelPlan {steps} sensitivityDbm={params.s} fadeMarginDb={params.fade} />
      {#snippet dataTable()}<LevelPlanTable {steps} />{/snippet}
    </ChartFrame>
  {/snippet}
</CalculatorShell>
