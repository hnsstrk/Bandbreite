<script lang="ts">
  /**
   * Satellitensysteme nach Einsatzgebiet filterbar, mit Bahnklasse, Höhe und
   * den daraus folgenden Kennwerten (Umlaufzeit, Signallaufzeit).
   * Die Daten stehen in `data/satelliteSystems.ts`, gerechnet wird in
   * `utils/orbitMath.ts`.
   */
  import Panel from './Panel.svelte';
  import StackTable from './StackTable.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { formatDistance, formatNumber } from '$lib/utils/formatting';
  import { orbitalPeriod, roundTripDelay } from '$lib/utils/orbitMath';
  import {
    ORBIT_CLASSES,
    SATELLITE_CATEGORY_LABELS,
    SATELLITE_SYSTEMS,
    satelliteSystemsByCategory,
    type SatelliteCategory
  } from '$lib/data/satelliteSystems';

  /** Sekunden je Minute und je Stunde. */
  const MINUTE_S = 60;
  const HOUR_S = 3600;
  const MS_PER_S = 1000;

  let category = $state<SatelliteCategory | 'alle'>('alle');

  const options = [
    { value: 'alle', label: `Alle Einsatzgebiete (${SATELLITE_SYSTEMS.length})` },
    ...(Object.keys(SATELLITE_CATEGORY_LABELS) as SatelliteCategory[]).map((id) => ({
      value: id,
      label: `${SATELLITE_CATEGORY_LABELS[id]} (${satelliteSystemsByCategory(id).length})`
    }))
  ];

  const rows = $derived(satelliteSystemsByCategory(category));

  function handleCategoryChange(value: string) {
    category = value as SatelliteCategory | 'alle';
  }

  /** Umlaufzeit lesbar: Minuten unterhalb einer Stunde, sonst Stunden. */
  function periodLabel(altitudeM: number): string {
    const seconds = orbitalPeriod(altitudeM);
    if (!Number.isFinite(seconds)) return '—';
    if (seconds < HOUR_S) return `${formatNumber(seconds / MINUTE_S, 0)} min`;
    return `${formatNumber(seconds / HOUR_S, 1)} h`;
  }

  function orbitLabel(id: string): string {
    return ORBIT_CLASSES.find((entry) => entry.id === id)?.nameDE ?? id;
  }
</script>

<Panel title="Satellitensysteme im Überblick" subtitle="Bahn, Bänder und die Folgen für den Funkbetrieb">
  {#snippet actions()}
    <span role="status">{rows.length} Systeme</span>
  {/snippet}

  <div class="filter">
    <Select label="Einsatzgebiet" value={category} {options} onchange={handleCategoryChange} />
  </div>

  <StackTable>
    <table class="data-table">
      <caption>
        Umlaufzeit und Signallaufzeit sind aus der Bahnhöhe gerechnet (Kreisbahn, Satellit im Zenit) und daher
        Richtwerte.
      </caption>
      <thead>
        <tr>
          <th scope="col">System</th>
          <th scope="col">Bahn</th>
          <th scope="col">Höhe</th>
          <th scope="col">Umlaufzeit</th>
          <th scope="col">Laufzeit hin und zurück</th>
          <th scope="col">Bänder</th>
          <th scope="col">Besonderheit</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as system (system.id)}
          <tr>
            <th scope="row">{system.nameDE}</th>
            <td data-label="Bahn">{orbitLabel(system.orbit)}</td>
            <td data-label="Höhe" class="num">{formatDistance(system.altitudeM, 0)}</td>
            <td data-label="Umlaufzeit" class="num">{periodLabel(system.altitudeM)}</td>
            <td data-label="Laufzeit hin und zurück" class="num"
              >{formatNumber(roundTripDelay(system.altitudeM) * MS_PER_S, 1)} ms</td
            >
            <td data-label="Bänder" class="bands wide">{system.bandsDE}</td>
            <td data-label="Besonderheit" class="note wide">{system.descriptionDE}</td>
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

  .num {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .bands {
    min-width: 11rem;
  }

  .note {
    min-width: 20rem;
  }
</style>
