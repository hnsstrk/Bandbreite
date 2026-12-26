<script lang="ts">
  /**
   * Kanaltabelle des UKW-Seefunks nach VO Funk Appendix 18.
   *
   * Reine Darstellung: Die Zeilen kommen gefiltert von außen, damit Filter und
   * Umrechner denselben Zustand teilen.
   */
  import { formatFrequency } from '$lib/utils/formatting';
  import StackTable from './StackTable.svelte';
  import { MARITIME_USAGE_LABELS, type MaritimeChannel } from '$lib/data/maritimeChannels';

  interface Props {
    rows: MaritimeChannel[];
    /** Kanal, der hervorgehoben wird. */
    highlight?: string;
  }

  let { rows, highlight }: Props = $props();
</script>

<StackTable>
  <table class="data-table">
    <caption>
      Sendefrequenzen im UKW-Seefunkband. Bei Einfrequenzbetrieb senden Schiff und Küste auf derselben Frequenz; bei
      Zweifrequenzbetrieb liegt die Küstenfrequenz 4,6 MHz höher.
    </caption>
    <thead>
      <tr>
        <th scope="col">Kanal</th>
        <th scope="col">Schiff sendet</th>
        <th scope="col">Küste sendet</th>
        <th scope="col">Betrieb</th>
        <th scope="col">Nutzung</th>
        <th scope="col">Hinweis</th>
      </tr>
    </thead>
    <tbody>
      {#each rows as row (row.channel)}
        <tr class:is-current={row.channel === highlight}>
          <th scope="row" class="channel">{row.channel}</th>
          <td data-label="Schiff sendet" class="freq">{formatFrequency(row.shipTxHz, 3)}</td>
          <td data-label="Küste sendet" class="freq">
            {row.duplex ? formatFrequency(row.coastTxHz, 3) : 'wie Schiff'}
          </td>
          <td data-label="Betrieb">{row.duplex ? 'Zweifrequenz' : 'Einfrequenz'}</td>
          <td data-label="Nutzung" class="usage">{MARITIME_USAGE_LABELS[row.usage]}</td>
          <td data-label="Hinweis" class="note wide">{row.noteDE}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</StackTable>

{#if rows.length === 0}
  <p class="empty">Kein Kanal passt zu dieser Auswahl.</p>
{/if}

<style>
  .freq {
    color: var(--color-ink);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .empty {
    margin: 0.5rem 0 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-subtle);
  }

  .channel,
  .usage {
    white-space: nowrap;
  }

  .note {
    min-width: 16rem;
  }
</style>
