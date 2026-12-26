<script lang="ts">
  /**
   * Not- und Sicherheitsfrequenzen des GMDSS auf Grenz- und Kurzwelle,
   * nach Band gruppiert. Daten aus `data/maritimeChannels.ts`.
   */
  import Panel from './Panel.svelte';
  import { shortFrequency } from '$lib/components/plot';
  import { MARITIME_HF_FREQUENCIES, type MaritimeHfMode } from '$lib/data/maritimeChannels';

  /** Anzeigetexte der Betriebsarten. */
  const MODE_LABELS: Record<MaritimeHfMode, string> = {
    sprechfunk: 'Sprechfunk (Einseitenband)',
    dsc: 'Digitaler Selektivruf',
    nbdp: 'Funkfernschreiben',
    navtex: 'NAVTEX'
  };

  /** Stellen, mit denen 2187,5 kHz und 16.804,5 kHz ungerundet erscheinen */
  const EXACT_DIGITS = 8;

  /** Bänder in der Reihenfolge ihres ersten Eintrags. */
  const groups = MARITIME_HF_FREQUENCIES.reduce<{ bandDE: string; entries: typeof MARITIME_HF_FREQUENCIES }[]>(
    (acc, entry) => {
      const found = acc.find((group) => group.bandDE === entry.bandDE);
      if (found) found.entries.push(entry);
      else acc.push({ bandDE: entry.bandDE, entries: [entry] });
      return acc;
    },
    []
  );
</script>

<Panel
  title="Not- und Sicherheitsfrequenzen unterhalb des UKW-Bandes"
  subtitle="Grenz- und Kurzwelle nach VO Funk Appendix 15"
>
  <div class="table-scroll">
    <table class="data-table">
      <caption>
        Jedes Band trägt dieselbe Dreiteilung: eine Frequenz für die digitale Alarmierung, eine für den anschließenden
        Sprechverkehr und eine für das Funkfernschreiben.
      </caption>
      <thead>
        <tr>
          <th scope="col">Band</th>
          <th scope="col">Frequenz</th>
          <th scope="col">Betriebsart</th>
          <th scope="col">Aufgabe</th>
        </tr>
      </thead>
      <tbody>
        {#each groups as group (group.bandDE)}
          {#each group.entries as entry, index (entry.id)}
            <tr>
              {#if index === 0}
                <th scope="row" rowspan={group.entries.length}>{group.bandDE}</th>
              {/if}
              <td class="freq">{shortFrequency(entry.frequencyHz, EXACT_DIGITS)}</td>
              <td>{MODE_LABELS[entry.mode]}</td>
              <td>{entry.noteDE}</td>
            </tr>
          {/each}
        {/each}
      </tbody>
    </table>
  </div>
</Panel>

<style>
  caption {
    text-align: left;
    padding-bottom: 0.5rem;
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  .freq {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    color: var(--color-ink);
  }
</style>
