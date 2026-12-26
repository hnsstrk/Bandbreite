<script lang="ts">
  /**
   * Gasdämpfung von 1 bis 350 GHz mit Resonanzen und Fenstern, ohne
   * Niederschlag. Das Diagramm ist dasselbe wie auf der Seite Atmosphärische
   * Dämpfung; dort kommen Regen, Nebel und Schnee dazu.
   */
  import AttenuationPlot from '$lib/components/charts/AttenuationPlot.svelte';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { STANDARD_PRESSURE_HPA, STANDARD_TEMPERATURE } from '$lib/data/constants';
  import { calculateAllAttenuation } from '$lib/utils/atmosphericAttenuation';
  import { formatAttenuation, formatNumber } from '$lib/utils/formatting';
  import {
    WATER_VAPOR_LIMITS,
    WINDOW_CURVE_MAX_GHZ,
    WINDOW_CURVE_MIN_GHZ,
    WINDOW_MARKERS
  } from './AttenuationWindowsModel';

  const DEFAULT_PROBE_GHZ = 60;

  let waterVaporDensity = $state<number>(WATER_VAPOR_LIMITS.default);
  let probeGHz = $state<number>(DEFAULT_PROBE_GHZ);

  const conditions = $derived({
    temperatureK: STANDARD_TEMPERATURE,
    pressureHpa: STANDARD_PRESSURE_HPA,
    waterVaporDensity,
    rainRateMmH: 0,
    fogDensityGM3: 0,
    snowRateMmH: 0,
    polarization: 'horizontal' as const,
    elevationAngleDeg: 0
  });
  const probe = $derived(calculateAllAttenuation(probeGHz, conditions));

  const formatGHz = (ghz: number) => `${formatNumber(ghz, ghz < 10 ? 2 : 1)} GHz`;
</script>

<WidgetFrame
  title="Atmosphärische Fenster"
  description="Dämpfung der Atmosphäre zwischen 1 und 350 Gigahertz: Summe, Sauerstoff und Wasserdampf, mit den Resonanzen und den Fenstern dazwischen."
  stacked
  interactive
  footnote="Volle Punkte: Resonanzen. Hohle Punkte: Fenster. Gase nach ITU-R P.676-13 bei 1.013,25 hPa und 15 °C, ohne Regen, Nebel und Schnee."
>
  <AttenuationPlot {conditions} bind:frequencyGHz={probeGHz} />

  {#snippet dataTable()}
    <table>
      <caption>Dämpfung an den markierten Frequenzen bei {formatNumber(waterVaporDensity, 1)} g/m³ Wasserdampf</caption>
      <thead><tr><th>Frequenz</th><th>Art</th><th>Dämpfung</th></tr></thead>
      <tbody>
        {#each WINDOW_MARKERS as marker (marker.id)}
          <tr>
            <td>{marker.label}</td>
            <td>{marker.kind === 'peak' ? 'Resonanz' : 'Fenster'}</td>
            <td>{formatAttenuation(calculateAllAttenuation(marker.frequencyGHz, conditions).total)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Abgelesene Frequenz"
      bind:value={probeGHz}
      min={WINDOW_CURVE_MIN_GHZ}
      max={WINDOW_CURVE_MAX_GHZ}
      scale="log"
      format={formatGHz}
      unitSymbol="GHz"
    />
    <Slider
      label="Wasserdampfdichte"
      bind:value={waterVaporDensity}
      min={WATER_VAPOR_LIMITS.min}
      max={WATER_VAPOR_LIMITS.max}
      step={0.5}
      format={(v) => `${formatNumber(v, 1)} g/m³`}
      unitSymbol="g/m³"
      ticks={[
        { at: 0, label: 'trocken' },
        { at: 7.5, label: 'Standard' },
        { at: 30, label: 'tropisch' }
      ]}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Dämpfung bei {formatGHz(probeGHz)}"
      value={formatAttenuation(probe.total)}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard label="Sauerstoff" value={formatAttenuation(probe.oxygen)} copyable={false} />
    <ResultCard label="Wasserdampf" value={formatAttenuation(probe.waterVapor)} copyable={false} />
    <ResultCard label="auf 10 km Strecke" value={formatNumber(probe.total * 10, 2)} unit="dB" copyable={false} />
  {/snippet}
</WidgetFrame>
