<script lang="ts">
  /** Frequenz und Wellenlänge ineinander umrechnen, mit Schnellwahl. */
  import Button from '$lib/components/ui/Button.svelte';
  import { shortFrequency } from '$lib/components/plot/format';
  import { pickBestUnit } from '$lib/components/ui/numberInputLogic.svelte';
  import { FREQUENCY_CONVERTER_PRESETS } from '$lib/data/presets';
  import { DEFAULT_FREQUENCY_UNIT, DEFAULT_WAVELENGTH_UNIT, FREQUENCY_UNITS, WAVELENGTH_UNITS } from '$lib/data/units';
  import { speedOfLight } from '$lib/stores/speedOfLight.svelte';
  import { frequencyToWavelength, wavelengthToFrequency } from '$lib/utils/calculations';
  import { convertFromHz, convertFromMeters, convertToHz, convertToMeters } from '$lib/utils/conversions';
  import FieldPair from './FieldPair.svelte';
  import UnitField from './UnitField.svelte';

  interface Props {
    frequencyHz?: number | null;
  }

  const DEFAULT_HZ = convertToHz(100, DEFAULT_FREQUENCY_UNIT);

  let { frequencyHz = $bindable(DEFAULT_HZ) }: Props = $props();

  let frequencyUnit = $state(DEFAULT_FREQUENCY_UNIT);
  let wavelengthUnit = $state(DEFAULT_WAVELENGTH_UNIT);

  // Das Prop ist die einzige Quelle des Werts. Kommt eine Änderung von außen, etwa aus dem
  // Spektrum, wechseln beide Felder auf eine lesbare Einheit; eigene Schreibzugriffe merken
  // sich den Wert und lassen die gewählte Einheit in Ruhe. Zur Vorgabe passen die Einheiten.
  let lastOwnHz: number | null | undefined = DEFAULT_HZ;
  $effect.pre(() => {
    if (frequencyHz === lastOwnHz) return;
    lastOwnHz = frequencyHz;
    if (frequencyHz) chooseUnits(frequencyHz);
  });

  function chooseUnits(hz: number) {
    frequencyUnit = pickBestUnit(hz, FREQUENCY_UNITS)?.id ?? frequencyUnit;
    chooseWavelengthUnit(hz);
  }

  function chooseWavelengthUnit(hz: number) {
    wavelengthUnit = pickBestUnit(frequencyToWavelength(hz), WAVELENGTH_UNITS)?.id ?? wavelengthUnit;
  }

  function setFrequencyHz(hz: number | null): number | null {
    lastOwnHz = hz;
    frequencyHz = hz;
    return hz;
  }

  const enterFrequency = (entered: number | null) =>
    setFrequencyHz(entered === null ? null : convertToHz(entered, frequencyUnit));

  const enterWavelength = (entered: number | null) =>
    setFrequencyHz(
      entered !== null && entered > 0 ? wavelengthToFrequency(convertToMeters(entered, wavelengthUnit)) : null
    );

  function applyPreset(hz: number) {
    setFrequencyHz(hz);
    frequencyUnit = 'GHz';
    chooseWavelengthUnit(hz);
  }
</script>

<FieldPair summary="Formel und Lichtgeschwindigkeit">
  {#snippet fields()}
    <UnitField
      id="frequency"
      label="Frequenz"
      value={frequencyHz}
      show={(hz) => convertFromHz(hz, frequencyUnit)}
      units={FREQUENCY_UNITS}
      unit={frequencyUnit}
      unitLabel="Frequenzeinheit"
      oninput={enterFrequency}
      onunitchange={(unit) => (frequencyUnit = unit)}
    />
    <UnitField
      id="wavelength"
      label="Wellenlänge"
      value={frequencyHz !== null && frequencyHz > 0 ? frequencyHz : null}
      show={(hz) => convertFromMeters(frequencyToWavelength(hz), wavelengthUnit)}
      units={WAVELENGTH_UNITS}
      unit={wavelengthUnit}
      unitLabel="Wellenlängeneinheit"
      oninput={enterWavelength}
      onunitchange={(unit) => (wavelengthUnit = unit)}
    />
  {/snippet}

  <div class="chips" role="group" aria-label="Schnellwahl Frequenz">
    {#each FREQUENCY_CONVERTER_PRESETS as preset (preset.hz)}
      <Button pressed={frequencyHz === preset.hz} onclick={() => applyPreset(preset.hz)}>
        {shortFrequency(preset.hz)} <span class="use">{preset.descriptionDE}</span>
      </Button>
    {/each}
  </div>

  {#snippet details()}
    <span class="formula">λ = c / f, mit c = {speedOfLight.display} m/s</span>
    <div class="chips" role="group" aria-label="Lichtgeschwindigkeit">
      <Button pressed={speedOfLight.isExact} onclick={() => speedOfLight.setExact()}>exakt</Button>
      <Button pressed={!speedOfLight.isExact} onclick={() => speedOfLight.setRounded()}>gerundet</Button>
    </div>
  {/snippet}
</FieldPair>

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  .use {
    margin-left: 0.25rem;
    font-weight: var(--font-weight-normal);
    opacity: 0.85;
  }

  .formula {
    font-size: var(--font-size-base);
    color: var(--color-ink);
  }
</style>
