<script lang="ts">
  /** Skin-Tiefe: Wie tief dringt ein Feld in Seewasser, Erde oder Metall ein? */
  import SkinDepthChart from '$lib/components/charts/SkinDepthChart.svelte';
  import { shortFrequency, shortLength, shortNumber } from '$lib/components/plot';
  import { GOOD_CONDUCTOR_LOSS_TANGENT_MIN } from '$lib/data/constants';
  import { FREQUENCY_UNITS } from '$lib/data/units';
  import { calculateSkinDepthWithValidity } from '$lib/utils/calculations';
  import { formatFixed } from '$lib/utils/formatting';
  import CalculatorChoice from './CalculatorChoice.svelte';
  import CalculatorField from './CalculatorField.svelte';
  import CalculatorGroup from './CalculatorGroup.svelte';
  import CalculatorSection from './CalculatorSection.svelte';
  import CalculatorShell from './CalculatorShell.svelte';
  import PresetChips from './PresetChips.svelte';
  import { CalculatorState } from './calculatorState.svelte';
  import { pickFrequencyUnit } from './fspl.svelte';
  import {
    CONDUCTIVITY_MAX,
    CONDUCTIVITY_MIN,
    MEDIA,
    PRACTICAL_DEPTH_FACTOR,
    SEAWATER_ROWS,
    SIGNAL_AT_TWO_DEPTHS,
    SKIN_FREQUENCY_MAX_HZ,
    SKIN_FREQUENCY_MIN_HZ,
    SKIN_FREQUENCY_PRESETS,
    SKIN_PARAMS,
    mediumForConductivity
  } from './skinDepth.svelte';

  /** Auswahlwert, wenn die Leitfähigkeit zu keinem Stoff passt */
  const CUSTOM_MEDIUM = 'eigen';
  const MEDIUM_OPTIONS = [
    ...MEDIA.map((medium) => ({ value: medium.id, label: medium.label })),
    { value: CUSTOM_MEDIUM, label: 'Eigener Wert' }
  ];

  const calc = new CalculatorState(SKIN_PARAMS);

  const skin = $derived(calculateSkinDepthWithValidity(calc.values.f, calc.values.sigma, calc.values.eps));
  const medium = $derived(mediumForConductivity(calc.values.sigma));
  const depth = $derived(shortLength(skin.depthM));
  const conductivity = $derived(`${shortNumber(calc.values.sigma)} S/m`);

  function handleMediumChange(id: string) {
    const next = MEDIA.find((entry) => entry.id === id);
    if (next) calc.apply({ sigma: next.conductivity, eps: next.relativePermittivity });
  }
</script>

<CalculatorShell
  href="/rechner/skin-tiefe/"
  state={calc}
  result={{
    label: 'Skin-Tiefe',
    value: depth,
    detail: `${medium?.label ?? 'Eigener Stoff'} bei ${shortFrequency(calc.values.f)}, das Feld ist dort auf 37 % gefallen`
  }}
  readings={[
    { label: 'Nutzbar bis etwa', value: shortLength(skin.depthM * PRACTICAL_DEPTH_FACTOR) },
    { label: 'Feld in doppelter Tiefe', value: `${formatFixed(SIGNAL_AT_TWO_DEPTHS * 100, 1)} %` }
  ]}
  notice={skin.isGoodConductor
    ? undefined
    : `Die Näherung gilt hier nicht: Der Verlustfaktor σ/(ωε) ist ${shortNumber(skin.lossTangent)}, nötig ist mindestens ${GOOD_CONDUCTOR_LOSS_TANGENT_MIN}. Das Feld dringt tiefer ein als angegeben.`}
  about="In einem leitenden Stoff fällt das Feld mit der Tiefe. Nach einer Skin-Tiefe sind noch 37 % der Feldstärke übrig, nach zwei 13,5 %. Je höher Frequenz und Leitfähigkeit, desto dünner die Schicht. Als nutzbar gelten beim U-Boot-Funk etwa 2,5 Skin-Tiefen."
  formulas={[
    {
      text: 'δ = √(2 / (2π · f · μ_0 · σ))',
      numbers: `= √(2 / (2π · ${shortFrequency(calc.values.f)} · μ_0 · ${conductivity})) = ${depth}`
    }
  ]}
  quantities={[
    { symbol: 'δ', meaning: 'Skin-Tiefe', value: depth },
    { symbol: 'f', meaning: 'Frequenz', value: shortFrequency(calc.values.f) },
    { symbol: 'σ', meaning: 'Leitfähigkeit', value: conductivity },
    { symbol: 'μ_0', meaning: 'Permeabilität des Vakuums', value: '4π · 10⁻⁷ H/m' },
    { symbol: 'ε_r', meaning: 'Permittivität, nur für die Gültigkeit', value: shortNumber(calc.values.eps) }
  ]}
  source="Pozar, Microwave Engineering, Abschnitt 1.4; Stoffwerte ITU-R P.527"
>
  {#snippet presets()}
    <PresetChips
      label="Vorgaben Frequenz"
      title="Frequenz"
      presets={SKIN_FREQUENCY_PRESETS}
      value={calc.values.f}
      onselect={(chip) => calc.apply({ f: chip.value })}
    />
  {/snippet}

  {#snippet inputs()}
    {#key calc.generation}
      <CalculatorGroup title="Welle">
        <CalculatorField
          label="Frequenz"
          bind:value={calc.values.f}
          min={SKIN_FREQUENCY_MIN_HZ}
          max={SKIN_FREQUENCY_MAX_HZ}
          unit={FREQUENCY_UNITS}
          pickUnit={pickFrequencyUnit}
          log
        />
      </CalculatorGroup>
      <CalculatorGroup title="Stoff">
        <CalculatorChoice
          label="Stoff"
          value={medium?.id ?? CUSTOM_MEDIUM}
          options={MEDIUM_OPTIONS}
          onchange={handleMediumChange}
        />
        <CalculatorField
          label="Leitfähigkeit"
          bind:value={calc.values.sigma}
          min={CONDUCTIVITY_MIN}
          max={CONDUCTIVITY_MAX}
          unit="S/m"
          log
        />
      </CalculatorGroup>
    {/key}
  {/snippet}

  {#snippet chart()}
    <SkinDepthChart
      frequencyHz={calc.values.f}
      conductivity={calc.values.sigma}
      relativePermittivity={calc.values.eps}
      onfrequencychange={(hz) => (calc.values.f = hz)}
    />
  {/snippet}

  <CalculatorSection
    title="U-Boot-Funk in Seewasser"
    intro="Getauchte U-Boote empfangen nur sehr niedrige Frequenzen. Der Preis ist die Datenrate: Im ELF-Bereich ist es typisch weniger als 1 Bit je Minute, das reicht nur für kurze Befehle."
  >
    <div class="table-scroll">
      <table class="data-table">
        <thead>
          <tr>
            <th scope="col">Frequenz</th><th scope="col">Beispiel</th><th scope="col">Skin-Tiefe</th>
            <th scope="col">Nutzbar, gerechnet</th><th scope="col">Nutzbar, Literatur</th>
          </tr>
        </thead>
        <tbody>
          {#each SEAWATER_ROWS as row (row.frequencyHz)}
            <tr>
              <th scope="row">{shortFrequency(row.frequencyHz)}</th>
              <td>{row.use}</td>
              <td>{shortLength(row.skinDepthM)}</td>
              <td>{shortLength(row.practicalDepthM)}</td>
              <td>{row.publishedDepthM ? shortLength(row.publishedDepthM) : '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </CalculatorSection>
</CalculatorShell>
