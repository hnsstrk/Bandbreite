<script lang="ts">
  /**
   * Senderdatenbank als Tabelle mit Filtern. Ein Klick auf den Namen öffnet die
   * Einzelheiten unter der Zeile. Filter- und Sortierlogik liegen in
   * `transmitterDatabaseLogic.svelte.ts`, die Detailtafel in
   * `TransmitterDetails.svelte`.
   */
  import { onMount, untrack } from 'svelte';
  import { TYPE_NAMES, type TransmitterSubtype } from '$lib/data/transmitters';
  import { formatFrequency, formatPowerWatts } from '$lib/utils/formatting';
  import Badge from './Badge.svelte';
  import TransmitterDetails from './TransmitterDetails.svelte';
  import TransmitterFilters from './TransmitterFilters.svelte';
  import { STATUS_CONFIG, filterTransmitters, type GroupFilter, type SortKey } from './transmitterDatabaseLogic.svelte';

  interface Props {
    /** Sender, dessen Detailtafel sofort offen sein soll (Deep-Link `?id=`) */
    initialSelectedId?: string | null;
  }

  let { initialSelectedId = null }: Props = $props();

  let query = $state('');
  let group = $state<GroupFilter>('all');
  let subtype = $state<'all' | TransmitterSubtype>('all');
  let sortKey = $state<SortKey>('frequency');
  let ascending = $state(true);
  let onlyActive = $state(false);
  // `untrack`: einmaliger Startwert; ein neuer Deep-Link baut die Liste über
  // `{#key}` in der Seite ohnehin neu auf.
  let selectedId = $state<string | null>(untrack(() => initialSelectedId));

  const filtered = $derived(filterTransmitters({ query, group, subtype, onlyActive, sortKey, ascending }));

  onMount(() => {
    if (selectedId) document.getElementById(`sender-${selectedId}`)?.scrollIntoView({ block: 'center' });
  });

  function handleRowClick(id: string) {
    selectedId = selectedId === id ? null : id;
  }

  function handleResetClick() {
    query = '';
    group = 'all';
    subtype = 'all';
    sortKey = 'frequency';
    ascending = true;
    onlyActive = false;
    selectedId = null;
  }
</script>

<TransmitterFilters
  bind:query
  bind:group
  bind:subtype
  bind:sortKey
  bind:ascending
  bind:onlyActive
  visibleCount={filtered.length}
  onreset={handleResetClick}
/>

<table>
  <thead>
    <tr>
      <th scope="col" class="number">Frequenz</th>
      <th scope="col">Sender</th>
      <th scope="col">Standort</th>
      <th scope="col">Typ</th>
      <th scope="col" class="number">Leistung</th>
      <th scope="col">Status</th>
    </tr>
  </thead>
  <tbody>
    {#each filtered as transmitter (transmitter.id)}
      {@const open = selectedId === transmitter.id}
      <tr id="sender-{transmitter.id}" class="row" class:open>
        <td class="number">{formatFrequency(transmitter.frequencyHz)}</td>
        <th scope="row">
          <button type="button" aria-expanded={open} onclick={() => handleRowClick(transmitter.id)}>
            {transmitter.nameDE}
          </button>
          {#if transmitter.pruefung}<span class="open-check">Wert wird geprüft</span>{/if}
        </th>
        <td>{transmitter.location.name}, {transmitter.location.country}</td>
        <td>{TYPE_NAMES[transmitter.type].nameDE}</td>
        <td class="number">{transmitter.powerWatts ? formatPowerWatts(transmitter.powerWatts, 1) : '—'}</td>
        <td>
          <Badge tone={STATUS_CONFIG[transmitter.status].tone} dot srPrefix="Status">
            {STATUS_CONFIG[transmitter.status].label}
          </Badge>
        </td>
      </tr>
      {#if open}
        <tr class="details"><td colspan="6"><TransmitterDetails {transmitter} /></td></tr>
      {/if}
    {:else}
      <tr><td colspan="6">Keine Sender gefunden. Filter zurücksetzen oder Suche ändern.</td></tr>
    {/each}
  </tbody>
</table>

<p class="footnote">
  Diese Datenbank dient Bildungszwecken. Aktuelle Frequenzen und Leistungen können abweichen; „Zuletzt geprüft“ nennt
  den Stand des Eintrags.
</p>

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
    border-bottom: 1px solid var(--color-line-subtle);
    text-align: left;
    vertical-align: top;
    color: var(--color-ink-muted);
  }

  thead th {
    border-bottom-color: var(--color-line-head);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink-subtle);
  }

  .number {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  td.number:first-child {
    color: var(--color-ink);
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

  .open-check {
    display: block;
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-normal);
    color: var(--color-ink-subtle);
  }

  .open > :is(th, td) {
    border-bottom-color: transparent;
    background-color: var(--color-brand-soft);
  }

  .open button {
    color: var(--color-ink);
  }

  .footnote {
    margin: 0;
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  /* Schmal: Name und Frequenz in der ersten Zeile, der Rest darunter */
  @media (max-width: 767px) {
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
      padding: 0;
      border: 0;
      background: none;
    }

    .row > th {
      grid-area: 1 / 1;
    }

    .row > td:first-child {
      grid-area: 1 / 2;
    }

    .row > td:nth-child(3) {
      grid-area: 2 / 1;
    }

    .row > td:nth-child(4) {
      grid-area: 3 / 1;
    }

    .row > td:nth-child(5) {
      grid-area: 2 / 2;
    }

    .row > td:nth-child(6) {
      grid-area: 3 / 2;
      text-align: right;
    }

    .row.open {
      background-color: var(--color-brand-soft);
    }
  }
</style>
