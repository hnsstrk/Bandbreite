<script lang="ts">
  /** Eingaben des Link-Budgets in der Reihenfolge des Signalwegs. */
  import { dbmToWatt } from '$lib/utils/conversions';
  import { formatPowerWatts } from '$lib/utils/formatting';
  import CalculatorField from './CalculatorField.svelte';
  import CalculatorGroup from './CalculatorGroup.svelte';
  import LinkBudgetAtmosphere from './LinkBudgetAtmosphere.svelte';
  import {
    CABLE_LOSS_MAX_DB,
    CABLE_LOSS_MIN_DB,
    DISTANCE_UNIT_OPTIONS,
    FADING_MARGIN_MAX_DB,
    FADING_MARGIN_MIN_DB,
    FREQUENCY_UNIT_OPTIONS,
    GAIN_MAX_DBI,
    GAIN_MIN_DBI,
    LINK_FREQUENCY_MAX_HZ,
    LINK_FREQUENCY_MIN_HZ,
    MISC_LOSS_MAX_DB,
    MISC_LOSS_MIN_DB,
    PATH_LENGTH_MAX_M,
    PATH_LENGTH_MIN_M,
    SENSITIVITY_MAX_DBM,
    SENSITIVITY_MIN_DBM,
    TX_POWER_MAX_DBM,
    TX_POWER_MIN_DBM
  } from './linkBudget.svelte';
  import type { LinkInputs } from './linkBudgetBalance';
  import { pickDistanceUnit, pickFrequencyUnit } from './fspl.svelte';

  interface Props {
    /** Wird direkt beschrieben */
    values: LinkInputs;
    atmosphericLossDb: number;
  }

  let { values = $bindable(), atmosphericLossDb }: Props = $props();

  const cable = { min: CABLE_LOSS_MIN_DB, max: CABLE_LOSS_MAX_DB, step: 0.1, unit: 'dB' };
  const gain = { min: GAIN_MIN_DBI, max: GAIN_MAX_DBI, step: 0.5, unit: 'dBi' };
</script>

<CalculatorGroup title="Sender">
  <CalculatorField
    label="Sendeleistung"
    bind:value={values.pt}
    min={TX_POWER_MIN_DBM}
    max={TX_POWER_MAX_DBM}
    step={1}
    unit="dBm"
    hint={formatPowerWatts(dbmToWatt(values.pt))}
  />
  <CalculatorField label="Kabel, Stecker" bind:value={values.lt} {...cable} />
  <CalculatorField label="Antennengewinn" bind:value={values.gt} {...gain} />
</CalculatorGroup>

<CalculatorGroup title="Strecke">
  <CalculatorField
    label="Distanz"
    bind:value={values.d}
    min={PATH_LENGTH_MIN_M}
    max={PATH_LENGTH_MAX_M}
    unit={DISTANCE_UNIT_OPTIONS}
    pickUnit={pickDistanceUnit}
    log
  />
  <CalculatorField
    label="Frequenz"
    bind:value={values.f}
    min={LINK_FREQUENCY_MIN_HZ}
    max={LINK_FREQUENCY_MAX_HZ}
    unit={FREQUENCY_UNIT_OPTIONS}
    pickUnit={pickFrequencyUnit}
    log
  />
  <CalculatorField
    label="Sonst. Verluste"
    bind:value={values.misc}
    min={MISC_LOSS_MIN_DB}
    max={MISC_LOSS_MAX_DB}
    step={0.5}
    unit="dB"
  />
  <LinkBudgetAtmosphere
    bind:enabled={values.atm}
    bind:path={values.path}
    bind:elevationDeg={values.el}
    lossDb={atmosphericLossDb}
  />
</CalculatorGroup>

<CalculatorGroup title="Empfänger">
  <CalculatorField label="Antennengewinn" bind:value={values.gr} {...gain} />
  <CalculatorField label="Kabel, Stecker" bind:value={values.lr} {...cable} />
  <CalculatorField
    label="Empfindlichkeit"
    bind:value={values.s}
    min={SENSITIVITY_MIN_DBM}
    max={SENSITIVITY_MAX_DBM}
    step={1}
    unit="dBm"
  />
  <CalculatorField
    label="Schwundreserve"
    bind:value={values.fade}
    min={FADING_MARGIN_MIN_DB}
    max={FADING_MARGIN_MAX_DB}
    step={0.5}
    unit="dB"
  />
</CalculatorGroup>
