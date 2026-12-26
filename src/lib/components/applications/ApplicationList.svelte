<script lang="ts">
  /** Alle Funkanwendungen als Liste: suchen, filtern, sortieren; eine Zeile öffnet ihre Einzelheiten. */
  import Button from '$lib/components/ui/Button.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { SERIES, shortFrequencyRange, shortPower } from '$lib/components/plot';
  import ApplicationFacts from './ApplicationFacts.svelte';
  import { ENTRIES, missingPowerText, type Entry, type SortKey } from './applicationModel';
  import { REVIEW_TEXT } from './applicationText';
  import type { ApplicationView } from './applicationView.svelte';
  import PowerKey from './PowerKey.svelte';

  interface Props {
    view: ApplicationView;
    onshow: (entry: Entry) => void;
  }

  let { view, onshow }: Props = $props();

  const COLUMNS: { key: SortKey; label: string }[] = [
    { key: 'name', label: 'Name' },
    { key: 'frequency', label: 'Frequenz' },
    { key: 'typical', label: 'Typische Leistung' },
    { key: 'max', label: 'Höchstens' },
    { key: 'category', label: 'Kategorie' },
    { key: 'review', label: 'Prüfung' }
  ];
  const sortOptions = COLUMNS.map(({ key, label }) => ({ value: key, label: `nach ${label}` }));

  const uid = $props.id();
  const count = $derived(view.inList.length);

  const isOpen = (entry: Entry) => view.origin === 'list' && view.selectedId === entry.id;

  function sortState(key: SortKey) {
    if (view.sorting.key !== key) return 'none';
    return view.sorting.descending ? 'descending' : 'ascending';
  }

  function handleRowClick(entry: Entry) {
    view.select(isOpen(entry) ? null : entry.id, 'list');
  }

  /** Die Art steht nur dabei, wenn sie von der typischen Leistung abweicht. */
  const maxLabel = ({ max, typical }: Entry) => (max && max.label !== typical?.label ? max.label : '');
</script>

<div class="filters">
  <label for="{uid}-search">Suchen</label>
  <input
    id="{uid}-search"
    type="search"
    class="input-field"
    placeholder="Name, Kategorie oder Norm"
    autocomplete="off"
    bind:value={view.query}
  />
  <Button pressed={view.onlyWindow} onclick={() => (view.onlyWindow = !view.onlyWindow)}>nur im Ausschnitt</Button>
  <Button pressed={view.onlyReview} onclick={() => (view.onlyReview = !view.onlyReview)}>nur Werte in Prüfung</Button>
  <Select
    class="application-sorting"
    ariaLabel="Sortierung"
    options={sortOptions}
    value={view.sorting.key}
    onchange={(key) => view.sortBy(key as SortKey)}
  />
  <span class="total" role="status">
    {count === ENTRIES.length ? `${count} Einträge` : `${count} von ${ENTRIES.length} Einträgen`}
  </span>
</div>

<table class="data-table">
  <thead>
    <tr>
      {#each COLUMNS as { key, label } (key)}
        <th scope="col" aria-sort={sortState(key)}>
          <button type="button" onclick={() => view.sortBy(key)}>{label}</button>
        </th>
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each view.inList as entry (entry.id)}
      {@const { id, typical, max } = entry}
      <!-- Die Schaltfläche im Zeilenkopf bedient die Tastatur; die Zeile vergrößert nur die Klickfläche. -->
      <tr
        id="anwendung-{id}"
        class="entry"
        class:is-current={id === view.selectedId}
        onclick={() => handleRowClick(entry)}
      >
        <th scope="row"><button type="button" aria-expanded={isOpen(entry)}>{entry.name}</button></th>
        <td class="frequency">{shortFrequencyRange(entry.from, entry.to)}</td>
        <td class="typical">
          {#if entry.plotted && typical?.kind}
            <PowerKey kind={typical.kind} review={Boolean(entry.review)} />
            <strong>{shortPower(typical.watt)}</strong>
            <span class="kind">{typical.label}{typical.original ? ` aus ${typical.original}` : ''}</span>
          {:else}
            {missingPowerText(entry)}
          {/if}
        </td>
        <td class="max">{max ? shortPower(max.watt) : '–'} <span class="kind">{maxLabel(entry)}</span></td>
        <td class="category">
          <i style:background={SERIES[view.highlighted.indexOf(entry.category)]}></i>{entry.categoryName}
        </td>
        <td class="review">{entry.review ? REVIEW_TEXT : ''}</td>
      </tr>
      {#if isOpen(entry)}
        <tr class="more">
          <td colspan={COLUMNS.length}>
            <ApplicationFacts {entry} onshow={() => onshow(entry)} onclose={() => view.select(null)} />
          </td>
        </tr>
      {/if}
    {:else}
      <tr><td colspan={COLUMNS.length}>Kein Eintrag passt zu Suche und Filter.</td></tr>
    {/each}
  </tbody>
</table>

<style>
  .filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }

  .filters label {
    font-size: var(--font-size-sm);
    color: var(--color-ink-subtle);
  }

  .filters input {
    width: 17.5rem;
  }

  .filters :global(.application-sorting) {
    display: none;
    flex: 1 1 10rem;
  }

  .total {
    margin-left: auto;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  thead button,
  .entry button {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }

  .entry button {
    font-weight: var(--font-weight-medium);
  }

  [aria-sort='ascending'] button,
  [aria-sort='descending'] button {
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  [aria-sort='ascending'] button::after {
    content: ' ▲';
  }

  [aria-sort='descending'] button::after {
    content: ' ▼';
  }

  .entry {
    cursor: pointer;
  }

  .entry:hover:not(.is-current) > * {
    background: var(--color-elevated);
  }

  .kind {
    font-size: var(--font-size-sm);
  }

  .entry strong {
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  i {
    display: inline-block;
    width: 0.625rem;
    height: 0.625rem;
    margin-right: 0.5rem;
    background: var(--color-rest);
  }

  .more > td {
    padding: 0.75rem 0.5rem 1rem;
    background: var(--color-surface);
  }

  @media (max-width: 47.99rem) {
    .filters label,
    thead,
    .max,
    .typical .kind,
    .review:empty {
      display: none;
    }

    .filters input {
      flex: 1 1 100%;
    }

    .filters :global(.application-sorting) {
      display: flex;
    }

    .total {
      width: 100%;
      margin: 0;
    }

    table,
    tbody,
    .more,
    .more > td {
      display: block;
    }

    .entry {
      display: grid;
      grid-template-columns: 1fr auto;
      padding: 0.4375rem 0;
      border-bottom: 1px solid var(--color-line-subtle);
    }

    .entry > * {
      padding: 0 0.25rem;
      border: 0;
    }

    .typical,
    .category {
      grid-column: 2;
      text-align: right;
    }

    .typical {
      grid-row: 1;
    }

    .frequency,
    .category {
      grid-row: 2;
      font-size: var(--font-size-sm);
    }

    .review {
      grid-column: 1 / 3;
      font-size: var(--font-size-sm);
    }

    .entry.is-current {
      background: var(--color-brand-soft);
    }
  }
</style>
