<script lang="ts">
  /**
   * Frequenzbereiche des Flugfunks und der Flugnavigation, nach Aufgabe
   * filterbar. Die Daten stehen in `data/aviationBands.ts`.
   */
  import Panel from './Panel.svelte';
  import StackTable from './StackTable.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { formatFrequencyRange } from '$lib/data/bands';
  import { shortFrequency } from '$lib/components/plot';
  import {
    AVIATION_BANDS,
    AVIATION_GROUP_LABELS,
    aviationBandsByGroup,
    type AviationBandGroup
  } from '$lib/data/aviationBands';

  let group = $state<AviationBandGroup | 'alle'>('alle');

  const options = [
    { value: 'alle', label: `Alle Aufgaben (${AVIATION_BANDS.length})` },
    ...(Object.keys(AVIATION_GROUP_LABELS) as AviationBandGroup[]).map((id) => ({
      value: id,
      label: `${AVIATION_GROUP_LABELS[id]} (${aviationBandsByGroup(id).length})`
    }))
  ];

  const rows = $derived(aviationBandsByGroup(group));

  function handleGroupChange(value: string) {
    group = value as AviationBandGroup | 'alle';
  }
</script>

<Panel title="Frequenzbereiche der Luftfahrt" subtitle="Sprechfunk, Navigation, Überwachung und Datenverbindungen">
  {#snippet actions()}
    <span role="status">{rows.length} Bereiche</span>
  {/snippet}

  <div class="filter">
    <Select label="Aufgabe" value={group} {options} onchange={handleGroupChange} />
  </div>

  <StackTable>
    <table class="data-table">
      <caption>
        Nennwerte nach ICAO Annex 10 und VO Funk Artikel 5. Ein Bereich kann mehreren Diensten zugewiesen sein.
      </caption>
      <thead>
        <tr>
          <th scope="col">System</th>
          <th scope="col">Frequenzbereich</th>
          <th scope="col">Raster</th>
          <th scope="col">Betriebsart</th>
          <th scope="col">Aufgabe</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as band (band.id)}
          <tr>
            <th scope="row">{band.nameDE}</th>
            <td data-label="Frequenzbereich" class="freq">
              {band.minHz === band.maxHz ? shortFrequency(band.minHz, 6) : formatFrequencyRange(band.minHz, band.maxHz)}
            </td>
            <td data-label="Raster" class="freq">{band.rasterHz > 0 ? shortFrequency(band.rasterHz) : '—'}</td>
            <td data-label="Betriebsart" class="wide">{band.modeDE}</td>
            <td data-label="Aufgabe" class="note wide">{band.descriptionDE}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </StackTable>
</Panel>

<style>
  .filter {
    max-width: 22rem;
    margin-bottom: 0.5rem;
  }

  .freq {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .note {
    min-width: 18rem;
  }
</style>
