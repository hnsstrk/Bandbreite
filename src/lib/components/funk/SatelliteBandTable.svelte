<script lang="ts">
  /**
   * Frequenzbänder der Erde-Weltraum-Strecke mit Auf- und Abwärtsstrecke.
   * Die Daten stehen in `data/satelliteSystems.ts`.
   */
  import Panel from './Panel.svelte';
  import StackTable from './StackTable.svelte';
  import { SATELLITE_BANDS } from '$lib/data/satelliteSystems';
  import { formatFrequencyRange } from '$lib/data/bands';
</script>

<Panel
  title="Bänder der Erde-Weltraum-Strecke"
  subtitle="Aufwärts liegt stets höher als abwärts — der Satellit bekommt die günstigere Frequenz"
>
  <StackTable>
    <table class="data-table">
      <caption>
        Nennbereiche nach VO Funk Artikel 5 und den Bandbuchstaben nach IEEE Std 521. Die tatsächlich genutzten
        Ausschnitte unterscheiden sich je nach Dienst und ITU-Region.
      </caption>
      <thead>
        <tr>
          <th scope="col">Band</th>
          <th scope="col">Aufwärts</th>
          <th scope="col">Abwärts</th>
          <th scope="col">Typische Nutzung</th>
          <th scope="col">Regen</th>
        </tr>
      </thead>
      <tbody>
        {#each SATELLITE_BANDS as band (band.id)}
          <tr>
            <th scope="row">{band.nameDE}</th>
            <td data-label="Aufwärts" class="freq">{formatFrequencyRange(band.uplinkMinHz, band.uplinkMaxHz)}</td>
            <td data-label="Abwärts" class="freq">{formatFrequencyRange(band.downlinkMinHz, band.downlinkMaxHz)}</td>
            <td data-label="Typische Nutzung" class="usage wide"
              >{band.noteDE ? `${band.usageDE}. ${band.noteDE}` : band.usageDE}</td
            >
            <td data-label="Regen" class="wide">{band.rainDE}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </StackTable>

  <p class="note">
    Warum die Aufteilung? Der Satellit hat wenig Sendeleistung und eine begrenzte Kühlung. Er bekommt deshalb die
    niedrigere, schwächer gedämpfte Frequenz für den Abwärtsweg. Die Erdfunkstelle kann dagegen mit großer Antenne und
    viel Leistung arbeiten und übernimmt den schwierigeren Aufwärtsweg.
  </p>
</Panel>

<style>
  .freq {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    color: var(--color-ink);
  }

  .note {
    margin: 1rem 0 0;
    font-size: var(--font-size-sm);
    line-height: var(--line-height-relaxed);
    color: var(--color-ink-muted);
  }

  tbody th {
    white-space: nowrap;
  }

  .usage {
    min-width: 16rem;
  }
</style>
