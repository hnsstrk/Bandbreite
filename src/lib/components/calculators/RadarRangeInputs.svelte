<script lang="ts">
  /** Eingaben des Radar-Rechners: Radar, Ziel und Empfänger. */
  import CalculatorField from './CalculatorField.svelte';
  import CalculatorGroup from './CalculatorGroup.svelte';
  import { pickFrequencyUnit } from './fspl.svelte';
  import {
    FREQUENCY_UNIT_OPTIONS,
    GAIN_MAX_DBI,
    GAIN_MIN_DBI,
    POWER_UNIT_OPTIONS,
    RADAR_FREQUENCY_MAX_HZ,
    RADAR_FREQUENCY_MIN_HZ,
    RCS_MAX_M2,
    RCS_MIN_M2,
    SENSITIVITY_MAX_DBM,
    SENSITIVITY_MIN_DBM,
    SYSTEM_LOSS_MAX_DB,
    SYSTEM_LOSS_MIN_DB,
    TX_POWER_MAX_W,
    TX_POWER_MIN_W,
    pickPowerUnit
  } from './radarRange.svelte';

  interface Props {
    /** Zustand des Rechners; die Felder schreiben direkt hinein */
    values: { f: number; pt: number; g: number; rcs: number; smin: number; l: number };
  }

  let { values = $bindable() }: Props = $props();
</script>

<CalculatorGroup title="Radar">
  <CalculatorField
    label="Frequenz"
    bind:value={values.f}
    min={RADAR_FREQUENCY_MIN_HZ}
    max={RADAR_FREQUENCY_MAX_HZ}
    unit={FREQUENCY_UNIT_OPTIONS}
    pickUnit={pickFrequencyUnit}
    log
  />
  <CalculatorField
    label="Sendeleistung"
    bind:value={values.pt}
    min={TX_POWER_MIN_W}
    max={TX_POWER_MAX_W}
    unit={POWER_UNIT_OPTIONS}
    pickUnit={pickPowerUnit}
    log
    hint="Spitzenleistung im Puls"
  />
  <CalculatorField
    label="Antennengewinn"
    bind:value={values.g}
    min={GAIN_MIN_DBI}
    max={GAIN_MAX_DBI}
    step={0.1}
    unit="dBi"
  />
  <CalculatorField
    label="Verluste"
    bind:value={values.l}
    min={SYSTEM_LOSS_MIN_DB}
    max={SYSTEM_LOSS_MAX_DB}
    step={0.5}
    unit="dB"
    hint="Hohlleiter, Duplexer, Auswertung: typisch 3 bis 10 dB"
  />
</CalculatorGroup>
<CalculatorGroup title="Ziel und Empfänger">
  <CalculatorField label="Radarquerschnitt" bind:value={values.rcs} min={RCS_MIN_M2} max={RCS_MAX_M2} unit="m²" log />
  <CalculatorField
    label="Empfindlichkeit"
    bind:value={values.smin}
    min={SENSITIVITY_MIN_DBM}
    max={SENSITIVITY_MAX_DBM}
    step={1}
    unit="dBm"
    hint="Typisch −90 bis −110 dBm"
  />
</CalculatorGroup>
