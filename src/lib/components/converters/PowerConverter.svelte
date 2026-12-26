<script lang="ts">
  /** Leistung in Watt und als Pegel in dBm oder dBW ineinander umrechnen. */
  import { pickBestUnit } from '$lib/components/ui/numberInputLogic.svelte';
  import { DEFAULT_POWER_UNIT_DB, DEFAULT_POWER_UNIT_WATT, POWER_UNITS_DB, POWER_UNITS_WATT } from '$lib/data/units';
  import { convertFromWatt, convertToWatt, dbWToWatt, dbmToWatt, wattToDbW, wattToDbm } from '$lib/utils/conversions';
  import FieldPair from './FieldPair.svelte';
  import UnitField from './UnitField.svelte';

  interface Props {
    powerWatt?: number | null;
  }

  const DEFAULT_WATT = 1;

  let { powerWatt = $bindable(DEFAULT_WATT) }: Props = $props();

  let wattUnit = $state(DEFAULT_POWER_UNIT_WATT);
  let dbUnit = $state(DEFAULT_POWER_UNIT_DB);

  // Wie im FrequencyConverter: Nur eine Änderung von außen wechselt die Einheit.
  let lastOwnWatt: number | null | undefined = DEFAULT_WATT;
  $effect.pre(() => {
    if (powerWatt === lastOwnWatt) return;
    lastOwnWatt = powerWatt;
    if (powerWatt) wattUnit = pickBestUnit(powerWatt, POWER_UNITS_WATT)?.id ?? wattUnit;
  });

  function setPowerWatt(watt: number | null): number | null {
    lastOwnWatt = watt;
    powerWatt = watt;
    return watt;
  }

  const enterWatt = (entered: number | null) =>
    setPowerWatt(entered !== null && entered > 0 ? convertToWatt(entered, wattUnit) : null);

  function enterLevel(entered: number | null) {
    if (entered === null) return setPowerWatt(null);
    return setPowerWatt(dbUnit === 'dbm' ? dbmToWatt(entered) : dbWToWatt(entered));
  }
</script>

<FieldPair summary="Formel">
  {#snippet fields()}
    <UnitField
      id="power-watt"
      label="Leistung"
      value={powerWatt}
      show={(watt) => convertFromWatt(watt, wattUnit)}
      units={POWER_UNITS_WATT}
      unit={wattUnit}
      unitLabel="Leistungseinheit (Watt)"
      oninput={enterWatt}
      onunitchange={(unit) => (wattUnit = unit)}
    />
    <UnitField
      id="power-db"
      label="Pegel"
      value={powerWatt !== null && powerWatt > 0 ? powerWatt : null}
      show={(watt) => (dbUnit === 'dbm' ? wattToDbm(watt) : wattToDbW(watt))}
      units={POWER_UNITS_DB}
      unit={dbUnit}
      unitLabel="Leistungseinheit (dB)"
      oninput={enterLevel}
      onunitchange={(unit) => (dbUnit = unit)}
    />
  {/snippet}

  <p>0 dBm sind 1 mW. 0 dBW sind 1 W.</p>

  {#snippet details()}
    <span class="formula">Pegel in dBm = 10 · log₁₀(P / 1 mW)</span>
    <span class="formula">Pegel in dBW = 10 · log₁₀(P / 1 W)</span>
  {/snippet}
</FieldPair>

<style>
  p {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .formula {
    font-size: var(--font-size-base);
    color: var(--color-ink);
  }
</style>
