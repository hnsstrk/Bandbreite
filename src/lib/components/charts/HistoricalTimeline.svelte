<script lang="ts">
  /**
   * Fernmeldegeschichte: alle Ereignisse aus `data/history.ts` in Themenspuren
   * über der Jahresachse, darunter dieselben Ereignisse als Tabelle mit Text.
   * Ein Klick im Bild springt zur Zeile. Auf schmalen Schirmen steht nur die
   * Tabelle, weil die Namen im Bild dort keinen Platz haben.
   */
  import { tick } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import { CATEGORY_CONFIG, HISTORICAL_EVENTS, type HistoricalEvent, type HistoryCategory } from '$lib/data/history';
  import Button from '$lib/components/ui/Button.svelte';
  import { shortFrequency, shortFrequencyRange } from '$lib/components/plot';
  import ChartFrame from './ChartFrame.svelte';
  import TimelineLanes from './TimelineLanes.svelte';
  import {
    CATEGORY_ENTRIES,
    MAX_YEAR,
    MIN_YEAR,
    categoryLanes,
    filterEvents,
    yearLabel,
    yearTicks
  } from './timelineData';

  /** Abstand der Jahresmarken */
  const TICK_STEP = 20;

  /** Leer heißt: alle Themen */
  const categories = new SvelteSet<HistoryCategory>();
  let onlyMajor = $state(false);
  let selectedId = $state<string | null>(null);

  const events = $derived(filterEvents(categories, onlyMajor));
  const lanes = $derived(categoryLanes(events));

  function handleCategoryClick(category: HistoryCategory) {
    if (!categories.delete(category)) categories.add(category);
    selectedId = null;
  }

  async function handleEventSelect(id: string) {
    selectedId = selectedId === id ? null : id;
    await tick();
    if (selectedId) document.getElementById(`ereignis-${id}`)?.scrollIntoView({ block: 'center' });
  }

  /** Person, Ort und Frequenz in einer Zeile */
  function details(event: HistoricalEvent): string {
    const { frequencyHz: from, frequencyHzMax: to } = event;
    const range = from && to ? shortFrequencyRange(from, to) : from ? shortFrequency(from, 4) : '';
    return [event.person, event.location, range].filter(Boolean).join(' · ');
  }
</script>

<div class="filters" role="group" aria-label="Themen">
  <Button size="sm" pressed={categories.size === 0} onclick={() => categories.clear()}>Alle Themen</Button>
  {#each CATEGORY_ENTRIES as entry (entry.id)}
    <Button size="sm" pressed={categories.has(entry.id)} onclick={() => handleCategoryClick(entry.id)}>
      {entry.label} ({entry.count})
    </Button>
  {/each}
  <Button size="sm" pressed={onlyMajor} onclick={() => (onlyMajor = !onlyMajor)}>Nur Meilensteine</Button>
</div>

<div class="chart">
  <ChartFrame
    description="Zeitstrahl von {MIN_YEAR} bis {MAX_YEAR} mit einer Spur je Thema. Jeder Punkt ist ein Ereignis mit Jahr und Titel; die Tabelle darunter nennt alle Einzelheiten."
    interactive
    footnote="Gefüllter Punkt: Meilenstein. Hohler Punkt: weiteres Ereignis. Ein Klick springt zur Zeile in der Tabelle."
  >
    <TimelineLanes
      {lanes}
      domain={[MIN_YEAR, MAX_YEAR]}
      ticks={yearTicks(TICK_STEP)}
      selected={selectedId}
      onselect={handleEventSelect}
    />
  </ChartFrame>
</div>

<table>
  <caption>{events.length} von {HISTORICAL_EVENTS.length} Ereignissen</caption>
  <thead>
    <tr>
      <th scope="col">Jahr</th>
      <th scope="col">Ereignis</th>
      <th scope="col">Was geschah</th>
      <th scope="col">Person, Ort, Frequenz</th>
      <th scope="col">Thema</th>
    </tr>
  </thead>
  <tbody>
    {#each events as event (event.id)}
      <tr id="ereignis-{event.id}" class:selected={selectedId === event.id}>
        <td class="year">{yearLabel(event)}</td>
        <th scope="row">{event.titleDE}</th>
        <td>{event.descriptionDE}</td>
        <td class="minor">{details(event)}</td>
        <td class="minor">{CATEGORY_CONFIG[event.category].nameDE}</td>
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
  }

  caption {
    padding-bottom: 0.375rem;
    text-align: left;
    color: var(--color-ink-muted);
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

  tbody th {
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .year {
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    color: var(--color-ink);
  }

  .minor {
    color: var(--color-ink-subtle);
  }

  tbody tr {
    scroll-margin-block: 8rem;
  }

  .selected {
    background-color: var(--color-brand-soft);
  }

  /* Schmal: Jahr als Zeitstrahl links, alles andere untereinander daneben */
  @media (max-width: 899px) {
    .chart,
    thead {
      display: none;
    }

    table,
    tbody {
      display: block;
    }

    tbody tr {
      display: grid;
      grid-template-columns: 5.5rem minmax(0, 1fr);
      padding-block: 0.5rem;
      border-bottom: 1px solid var(--color-line-subtle);
    }

    tbody :is(th, td) {
      grid-column: 2;
      padding: 0;
      border: 0;
    }

    tbody .year {
      grid-column: 1;
      grid-row: 1 / span 4;
    }
  }
</style>
