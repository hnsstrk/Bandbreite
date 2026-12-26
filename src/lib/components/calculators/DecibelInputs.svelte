<script lang="ts">
  /** Eingaben des Pegelrechners. Führend ist der Pegel in dBm; Leistung und Spannung schreiben ihn zurück. */
  import { shortNumber } from '$lib/components/plot';
  import { pickBestUnit, type UnitOption } from '$lib/components/ui/numberInputLogic.svelte';
  import { wattToDbm } from '$lib/utils/conversions';
  import { dbToPowerRatio, dbToVoltageRatio, levelsFromDbm, voltToWatt } from '$lib/utils/decibel';
  import type { ParamValues } from '$lib/utils/urlState.svelte';
  import CalculatorChoice from './CalculatorChoice.svelte';
  import CalculatorField from './CalculatorField.svelte';
  import CalculatorGroup from './CalculatorGroup.svelte';
  import {
    IMPEDANCE_OPTIONS,
    LEVEL_MAX_DBM,
    LEVEL_MIN_DBM,
    POWER_MAX_W,
    POWER_MIN_W,
    POWER_UNITS,
    RATIO_MAX_DB,
    RATIO_MIN_DB,
    VOLTAGE_UNITS,
    parseChain,
    serializeChain,
    type DECIBEL_PARAMS
  } from './decibelCalculatorLogic.svelte';

  /** `values` wird direkt beschrieben. */
  let { values = $bindable() }: { values: ParamValues<typeof DECIBEL_PARAMS> } = $props();

  const impedanceOhm = $derived(Number(values.z));
  const levels = $derived(levelsFromDbm(values.l, impedanceOhm));
  const stages = $derived(parseChain(values.c));
  const bestUnit = (units: UnitOption[]) => (value: number) => pickBestUnit(value, units)?.id ?? units[0].id;

  function handleStageChange(id: string, db: number) {
    values.c = serializeChain(stages.map((stage) => (stage.id === id ? { ...stage, db } : stage)));
  }
</script>

<CalculatorGroup title="Pegel">
  <CalculatorField label="Pegel" bind:value={values.l} min={LEVEL_MIN_DBM} max={LEVEL_MAX_DBM} step={0.1} unit="dBm" />
  <CalculatorField
    label="Leistung"
    value={levels.watt}
    min={POWER_MIN_W}
    max={POWER_MAX_W}
    unit={POWER_UNITS}
    pickUnit={bestUnit(POWER_UNITS)}
    log
    onchange={(watt) => (values.l = wattToDbm(watt))}
  />
  <CalculatorField
    label="Spannung"
    value={levels.volt}
    min={levelsFromDbm(LEVEL_MIN_DBM, impedanceOhm).volt}
    max={levelsFromDbm(LEVEL_MAX_DBM, impedanceOhm).volt}
    unit={VOLTAGE_UNITS}
    pickUnit={bestUnit(VOLTAGE_UNITS)}
    log
    onchange={(volt) => (values.l = wattToDbm(voltToWatt(volt, impedanceOhm)))}
  />
  <CalculatorChoice label="Impedanz" bind:value={values.z} options={IMPEDANCE_OPTIONS} />
</CalculatorGroup>

<CalculatorGroup title="Verhältnis">
  <CalculatorField
    label="Unterschied"
    bind:value={values.r}
    min={RATIO_MIN_DB}
    max={RATIO_MAX_DB}
    step={0.1}
    unit="dB"
    hint="Leistung × {shortNumber(dbToPowerRatio(values.r))}, Spannung × {shortNumber(dbToVoltageRatio(values.r))}"
  />
</CalculatorGroup>

<CalculatorGroup title="Kette">
  {#each stages as stage (stage.id)}
    <CalculatorField
      label={stage.label}
      value={stage.db}
      min={stage.min}
      max={stage.max}
      step={1}
      unit={stage.unit}
      onchange={(db) => handleStageChange(stage.id, db)}
    />
  {/each}
</CalculatorGroup>
