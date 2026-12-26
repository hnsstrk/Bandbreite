<script lang="ts">
  /**
   * Atmosphärische Dämpfung samt Regen, Nebel und Schnee. Die Regler schreiben
   * in den gemeinsamen Speicher `atmosphericParameters`.
   */
  import AtmosphericInputs from '$lib/components/converters/AtmosphericInputs.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { atmosphericParameters } from '$lib/stores/atmosphericParameters.svelte';
  import { calculateAllAttenuation } from '$lib/utils/atmosphericAttenuation';
  import { formatAttenuation, formatFrequency } from '$lib/utils/formatting';
  import AttenuationPlot from './AttenuationPlot.svelte';
  import AttenuationTable from './AttenuationTable.svelte';
  import ChartFrame from './ChartFrame.svelte';
  import { visibleSeries } from './attenuationChartData';

  /** Beginnt auf der Sauerstofflinie, wie das Widget im Kapitel. */
  let frequencyGHz = $state(60);

  const conditions = $derived(atmosphericParameters.allConditions);
  const probe = $derived({ frequencyGHz, ...calculateAllAttenuation(frequencyGHz, conditions) });
  const parts = $derived(visibleSeries(conditions).filter(({ id }) => id !== 'total' && id !== 'totalAll'));

  const TABLE_FREQUENCIES = [1, 10, 22.235, 35, 60, 94, 118.75, 183.31, 300] as const;
  const rows = $derived(
    TABLE_FREQUENCIES.map((frequency) => ({
      frequency,
      ...calculateAllAttenuation(frequency, conditions)
    }))
  );
</script>

<ChartFrame
  description="Dämpfung in Dezibel je Kilometer über der Frequenz von 1 bis 350 Gigahertz: Summe, Sauerstoff, Wasserdampf und eingestellter Niederschlag, mit markierten Resonanzen und Fenstern"
  footnote="Volle Punkte: Resonanzen. Hohle Punkte: Fenster. Gase nach ITU-R P.676-13, Regen nach P.838-3, Nebel nach P.840-9. Voreingestellt ist die Standardatmosphäre mit 15 °C, 1.013,25 hPa und 7,5 g/m³ Wasserdampf."
  interactive
  stacked
>
  {#snippet readout()}
    <ResultCard
      label="Dämpfung bei {formatFrequency(frequencyGHz * 1e9, 1)}"
      value={formatAttenuation(probe.totalAll)}
      emphasis="hero"
      copyable={false}
    />
    {#each parts as part (part.id)}
      <ResultCard label={part.label} value={formatAttenuation(part.value(probe))} copyable={false} />
    {/each}
  {/snippet}

  <AttenuationPlot {conditions} bind:frequencyGHz />

  {#snippet dataTable()}
    <AttenuationTable {rows} />
  {/snippet}

  {#snippet controls()}
    <AtmosphericInputs />
  {/snippet}
</ChartFrame>
