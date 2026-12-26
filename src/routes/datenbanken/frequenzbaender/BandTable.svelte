<script lang="ts">
  /**
   * Tabelle der Bänder eines Bandsystems. Ein Klick auf den Namen öffnet die
   * Einzelheiten unter der Zeile.
   */
  import type { FrequencyBandDetail } from '$lib/data/frequencyBands';
  import BandDetails from './BandDetails.svelte';
  import { PROPAGATION_LABELS, bandCenterHz, bandRange } from './bandCategories.svelte';

  interface Props {
    bands: FrequencyBandDetail[];
    /** Kennungen der Bänder, die die gesuchte Frequenz enthalten */
    matches: Set<string>;
    selectedId: string | null;
    onselect: (id: string | null) => void;
  }

  let { bands, matches, selectedId, onselect }: Props = $props();
</script>

<table>
  <caption class="sr-only">Bänder des gewählten Systems</caption>
  <thead>
    <tr>
      <th scope="col">Band</th>
      <th scope="col">Frequenzbereich</th>
      <th scope="col">Wellenlänge</th>
      <th scope="col">Ausbreitung</th>
      <th scope="col">Anwendungen</th>
      <th scope="col"><span class="sr-only">Spektrum</span></th>
    </tr>
  </thead>
  <tbody>
    {#each bands as band (band.id)}
      {@const open = selectedId === band.id}
      <tr class="row" class:open class:match={matches.has(band.id)}>
        <th scope="row">
          <button type="button" aria-expanded={open} onclick={() => onselect(open ? null : band.id)}>
            {band.nameDE}
          </button>
          {#if matches.has(band.id)}<span class="sr-only">enthält die gesuchte Frequenz</span>{/if}
        </th>
        <td class="number">{bandRange(band)}</td>
        <td class="number">{band.wavelength.replace(' - ', '–')}</td>
        <td>{PROPAGATION_LABELS[band.propagationMode]}</td>
        <td>{band.applicationsDE.join(', ')}</td>
        <td class="link">
          <a href="/spektrum/?f={bandCenterHz(band)}" aria-label="{band.nameDE} im Spektrum zeigen">Spektrum</a>
        </td>
      </tr>
      {#if open}
        <tr class="details"><td colspan="6"><BandDetails {band} /></td></tr>
      {/if}
    {/each}
  </tbody>
</table>

<style>
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
  }

  th,
  td {
    padding: 0.375rem 1rem 0.375rem 0;
    text-align: left;
    vertical-align: top;
    color: var(--color-ink-muted);
    border-bottom: 1px solid var(--color-line-subtle);
  }

  thead th {
    border-bottom-color: var(--color-line-head);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink-subtle);
  }

  .number {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .row > .number:nth-child(2) {
    color: var(--color-ink);
  }

  .link {
    padding-right: 0;
    text-align: right;
  }

  .link a {
    color: var(--color-brand);
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  button {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    font-weight: var(--font-weight-semibold);
    text-align: left;
    color: var(--color-brand);
    cursor: pointer;
  }

  button:hover {
    text-decoration: underline;
  }

  /* Orange markiert überall den eingestellten Wert: hier die gesuchte Frequenz */
  .match > th {
    box-shadow: inset 3px 0 0 var(--color-marker);
    padding-left: 0.625rem;
  }

  .open > :is(th, td) {
    border-bottom-color: transparent;
    background-color: var(--color-brand-soft);
  }

  .open button {
    color: var(--color-ink);
  }

  /* Schmal: je Band ein kurzer Block statt einer rollenden Tabelle */
  @media (max-width: 1023px) {
    thead {
      display: none;
    }

    table,
    tbody,
    .details,
    .details td {
      display: block;
    }

    .row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0.125rem 0.75rem;
      padding-block: 0.5rem;
      border-bottom: 1px solid var(--color-line-subtle);
    }

    .row > :is(th, td) {
      padding-block: 0;
      padding-right: 0;
      border: 0;
      background: none;
    }

    .row > .number {
      text-align: right;
    }

    .row > td:nth-child(3) {
      grid-area: 2 / 2;
    }

    .row > td:nth-child(4) {
      grid-area: 2 / 1;
    }

    .row > td:nth-child(5) {
      grid-area: 3 / 1;
    }

    .row > td:nth-child(6) {
      grid-area: 3 / 2;
    }

    .row.open {
      background-color: var(--color-brand-soft);
    }
  }
</style>
