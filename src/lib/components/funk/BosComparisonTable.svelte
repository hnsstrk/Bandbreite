<script lang="ts">
  /**
   * Gegenüberstellung des analogen BOS-Funks und des TETRA-Digitalfunks.
   * Die Zeilen stehen in `BosTimelineModel.ts`.
   */
  import Panel from './Panel.svelte';
  import StackTable from './StackTable.svelte';
  import { BOS_COMPARISON } from './BosTimelineModel';
</script>

<Panel title="Analog und digital im Vergleich" subtitle="Was sich mit dem Digitalfunk geändert hat">
  <StackTable>
    <table class="data-table">
      <caption>
        Nur öffentlich veröffentlichte Systemeigenschaften. Rufgruppenpläne, Schlüsselmaterial und Betriebsunterlagen
        der Behörden sind nicht öffentlich und stehen hier bewusst nicht.
      </caption>
      <thead>
        <tr>
          <th scope="col">Merkmal</th>
          <th scope="col">Analoger BOS-Funk</th>
          <th scope="col">BOS-Digitalfunk (TETRA)</th>
        </tr>
      </thead>
      <tbody>
        {#each BOS_COMPARISON as row (row.aspectDE)}
          <tr>
            <th scope="row">{row.aspectDE}</th>
            <td data-label="Analoger BOS-Funk">{row.analogDE}</td>
            <td data-label="BOS-Digitalfunk (TETRA)" class="digital">{row.digitalDE}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </StackTable>
</Panel>

<style>
  .digital {
    color: var(--color-ink);
  }

  td {
    min-width: 14rem;
  }
</style>
