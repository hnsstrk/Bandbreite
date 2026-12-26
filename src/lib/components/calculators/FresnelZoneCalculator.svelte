<script lang="ts">
  /**
   * Fresnel-Zonen-Rechner: Wie viel Platz braucht eine Funkstrecke um die
   * Sichtlinie, und reicht er über Boden und Hindernis?
   */
  import ChartFrame from '$lib/components/charts/ChartFrame.svelte';
  import FresnelSection from '$lib/components/charts/FresnelSection.svelte';
  import { shortFrequency, shortLength } from '$lib/components/plot';
  import { computeFresnelPath, describeClearance } from '$lib/components/widgets/FresnelModel';
  import { FRESNEL_CLEARANCE_FRACTION, calculateFresnelRadius } from '$lib/utils/calculations';
  import { formatFixed, formatPowerDb, formatWavelength } from '$lib/utils/formatting';
  import CalculatorField from './CalculatorField.svelte';
  import CalculatorGroup from './CalculatorGroup.svelte';
  import CalculatorShell from './CalculatorShell.svelte';
  import CalculatorToggle from './CalculatorToggle.svelte';
  import PresetChips from './PresetChips.svelte';
  import { CalculatorState } from './calculatorState.svelte';
  import {
    DISTANCE_UNIT_OPTIONS,
    FREQUENCY_UNIT_OPTIONS,
    FRESNEL_ANTENNA_MAX_M,
    FRESNEL_ANTENNA_MIN_M,
    FRESNEL_DISTANCE_PRESETS,
    FRESNEL_FREQUENCY_MAX_HZ,
    FRESNEL_FREQUENCY_MIN_HZ,
    FRESNEL_FREQUENCY_PRESETS,
    FRESNEL_OBSTACLE_MAX_M,
    FRESNEL_PARAMS,
    TOTAL_DISTANCE_MAX_M,
    TOTAL_DISTANCE_MIN_M,
    clampObstaclePosition
  } from './fresnelZone.svelte';
  import { pickDistanceUnit, pickFrequencyUnit } from './fspl.svelte';

  const calc = new CalculatorState(FRESNEL_PARAMS);

  /** Das Hindernis bleibt im Inneren der Strecke, auch wenn sie kürzer wird. */
  const atM = $derived(clampObstaclePosition(calc.values.o, calc.values.d));
  const path = $derived(
    computeFresnelPath(calc.values.d, calc.values.f, atM / calc.values.d, calc.values.ho, calc.values.ha)
  );
  const radiusM = $derived(path.clearance.radiusM);
  const secondRadiusM = $derived(calculateFresnelRadius(path.wavelengthM, path.d1M, path.d2M, 2));
  const wavelength = $derived(formatWavelength(path.wavelengthM));
  const meters = (value: number) => `${formatFixed(value, 2)} m`;

  function handleDistanceChange(distanceM: number) {
    calc.values.o = clampObstaclePosition(calc.values.o, distanceM);
  }

  function applyDistancePreset(distanceM: number) {
    calc.apply({ d: distanceM, o: clampObstaclePosition(calc.values.o, distanceM) });
  }
</script>

<CalculatorShell
  href="/rechner/fresnel/"
  state={calc}
  result={{ label: '1. Fresnel-Zone am Hindernis', value: meters(radiusM) }}
  verdict={{
    status: path.tightest.clearance.status === 'frei' ? 'ja' : 'nein',
    ...describeClearance(path.tightest)
  }}
  readings={[
    { label: '60 % davon', value: meters(radiusM * FRESNEL_CLEARANCE_FRACTION) },
    { label: 'In Streckenmitte', value: meters(path.midRadiusM) },
    { label: '2. Zone', value: meters(secondRadiusM) },
    { label: 'Beugung am Hindernis', value: formatPowerDb(path.clearance.lossDb) }
  ]}
  about="Eine Funkwelle braucht Platz um die Sichtlinie. Bleiben 60 % der ersten Fresnel-Zone frei, geht praktisch nichts zusätzlich zur Freiraumdämpfung verloren. Der Boden wölbt sich mit der Erde, hier mit 4/3 des Erdradius für die Standardatmosphäre. Anteile der zweiten Zone kommen gegenphasig an und schwächen das Signal."
  formulas={[
    {
      text: 'r_n = √(n · λ · d_1 · d_2 / D)',
      numbers: `= √(1 · ${wavelength} · ${shortLength(path.d1M)} · ${shortLength(path.d2M)} / ${shortLength(calc.values.d)}) = ${meters(radiusM)}`
    }
  ]}
  quantities={[
    { symbol: 'r_n', meaning: 'Radius der n-ten Zone, hier n = 1', value: meters(radiusM) },
    { symbol: 'λ', meaning: `Wellenlänge bei ${shortFrequency(calc.values.f)}`, value: wavelength },
    { symbol: 'd_1', meaning: 'Sender bis Hindernis', value: shortLength(path.d1M) },
    { symbol: 'd_2', meaning: 'Hindernis bis Empfänger', value: shortLength(path.d2M) },
    { symbol: 'D', meaning: 'Streckenlänge', value: shortLength(calc.values.d) }
  ]}
  source="ITU-R P.530-18 (Freiheit), P.526-15 (Beugung an einer Kante), P.834-9 (Erdradius)"
>
  {#snippet presets()}
    <PresetChips
      label="Vorgaben Frequenz"
      title="Frequenz"
      presets={FRESNEL_FREQUENCY_PRESETS}
      value={calc.values.f}
      onselect={(chip) => calc.apply({ f: chip.value })}
    />
    <PresetChips
      label="Vorgaben Strecke"
      title="Strecke"
      presets={FRESNEL_DISTANCE_PRESETS}
      value={calc.values.d}
      onselect={(chip) => applyDistancePreset(chip.value)}
    />
  {/snippet}

  {#snippet inputs()}
    {#key calc.generation}
      <CalculatorGroup title="Strecke">
        <CalculatorField
          label="Frequenz"
          bind:value={calc.values.f}
          min={FRESNEL_FREQUENCY_MIN_HZ}
          max={FRESNEL_FREQUENCY_MAX_HZ}
          unit={FREQUENCY_UNIT_OPTIONS}
          pickUnit={pickFrequencyUnit}
          log
        />
        <CalculatorField
          label="Länge"
          bind:value={calc.values.d}
          min={TOTAL_DISTANCE_MIN_M}
          max={TOTAL_DISTANCE_MAX_M}
          unit={DISTANCE_UNIT_OPTIONS}
          pickUnit={pickDistanceUnit}
          log
          onchange={handleDistanceChange}
        />
        <CalculatorField
          label="Antennenhöhe"
          bind:value={calc.values.ha}
          min={FRESNEL_ANTENNA_MIN_M}
          max={FRESNEL_ANTENNA_MAX_M}
          unit="m"
          log
          hint="beide Antennen, über Grund"
        />
      </CalculatorGroup>
      <CalculatorGroup title="Hindernis">
        <CalculatorField
          label="Ab Sender"
          value={atM}
          min={clampObstaclePosition(0, calc.values.d)}
          max={clampObstaclePosition(calc.values.d, calc.values.d)}
          unit={DISTANCE_UNIT_OPTIONS}
          pickUnit={() => pickDistanceUnit(calc.values.d)}
          step={calc.values.d / 100}
          onchange={(meters) => (calc.values.o = meters)}
        />
        <CalculatorField
          label="Höhe"
          bind:value={calc.values.ho}
          min={0}
          max={FRESNEL_OBSTACLE_MAX_M}
          step={1}
          unit="m"
        />
      </CalculatorGroup>
    {/key}
    <CalculatorGroup title="Diagramm">
      <CalculatorToggle label="2. Zone zeigen" bind:checked={calc.values.z2} />
    </CalculatorGroup>
  {/snippet}

  {#snippet chart()}
    <ChartFrame
      interactive
      description="Geländeschnitt einer Strecke von {shortLength(
        calc.values.d
      )} mit der ersten Fresnel-Zone um die Sichtlinie. {describeClearance(path.tightest).text}"
      footnote="Orange: Ort des Hindernisses, verschiebbar. Höhen stark überhöht. Die Beugung gilt für eine einzelne scharfe Kante."
    >
      <FresnelSection
        {path}
        antennaHeightM={calc.values.ha}
        obstacleHeightM={calc.values.ho}
        secondZone={calc.values.z2}
        onobstaclechange={(meters) => (calc.values.o = clampObstaclePosition(meters, calc.values.d))}
      />
      {#snippet dataTable()}
        <table>
          <caption>Radius der Zonen am Hindernis</caption>
          <tbody>
            <tr><th scope="row">1. Zone</th><td>{meters(radiusM)}</td></tr>
            <tr><th scope="row">60 % der 1. Zone</th><td>{meters(radiusM * FRESNEL_CLEARANCE_FRACTION)}</td></tr>
            <tr><th scope="row">2. Zone</th><td>{meters(secondRadiusM)}</td></tr>
            <tr><th scope="row">Erdbuckel am Hindernis</th><td>{meters(path.bulgeM)}</td></tr>
          </tbody>
        </table>
      {/snippet}
    </ChartFrame>
  {/snippet}
</CalculatorShell>
