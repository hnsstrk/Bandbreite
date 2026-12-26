<script lang="ts">
  /**
   * Trefferliste der Suchseite: erst der Frequenz-Modus (Aktionen und passende
   * Bänder), dann die Ergebnisgruppen als Listen mit eigener Überschrift.
   */
  import { formatFrequency } from '$lib/utils/formatting';
  import { slugify } from '$lib/utils/slug';
  import type { FrequencyResult, SearchPageGroup } from './searchPage';

  interface Props {
    groups: SearchPageGroup[];
    /** Erkannte Frequenz mit Aktionen, sonst null */
    frequency: FrequencyResult | null;
  }

  let { groups, frequency }: Props = $props();

  const frequencyLabel = $derived(
    frequency
      ? `${formatFrequency(frequency.parsed.hz, 3)}${frequency.parsed.assumedUnit ? ' (MHz angenommen)' : ''}`
      : ''
  );
</script>

{#if frequency}
  <section class="group" aria-labelledby="gruppe-frequenz">
    <h2 class="group__title" id="gruppe-frequenz">Frequenz {frequencyLabel}</h2>
    <ul class="group__list">
      {#each frequency.actions as action (action.id)}
        <li>
          <a class="hit" href={action.href}>
            <span class="hit__label">{action.label}</span>
            {#if action.sublabel}<span class="hit__sub">{action.sublabel}</span>{/if}
          </a>
        </li>
      {/each}
    </ul>
    {#if frequency.matches.length > 0}
      <h3 class="group__subtitle">Bänder und Dienste in diesem Bereich</h3>
      <ul class="group__list">
        {#each frequency.matches as entry (entry.id)}
          <li>
            <a class="hit" href={entry.href}>
              <span class="hit__label">{entry.title}</span>
              {#if entry.subtitle}<span class="hit__sub">{entry.subtitle}</span>{/if}
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
{/if}

{#each groups as group (group.type)}
  {@const headingId = `gruppe-${slugify(group.label)}`}
  <section class="group" aria-labelledby={headingId}>
    <h2 class="group__title" id={headingId}>
      {group.label}
      <span class="group__count">{group.entries.length}</span>
    </h2>
    <ul class="group__list">
      {#each group.entries as entry (entry.id)}
        <li>
          <a class="hit" href={entry.href}>
            <span class="hit__label">{entry.title}</span>
            {#if entry.subtitle}<span class="hit__sub">{entry.subtitle}</span>{/if}
          </a>
        </li>
      {/each}
    </ul>
  </section>
{/each}

<style>
  .group {
    margin-bottom: 2rem;
  }

  .group__title {
    margin: 0;
    padding: 0.625rem 0 0.375rem;
    border-top: 1px solid var(--color-line-head);
    font-size: 1rem;
    font-weight: var(--font-weight-semibold);
    line-height: 1.375rem;
    color: var(--color-ink);
  }

  .group__subtitle {
    margin: 1rem 0 0.375rem;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink-muted);
  }

  .group__count {
    margin-left: 0.25rem;
    font-weight: var(--font-weight-normal);
    color: var(--color-ink-subtle);
  }

  .group__list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(20rem, 100%), 1fr));
    column-gap: 1.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .hit {
    display: block;
    height: 100%;
    padding: 0.5rem 0;
    border-top: 1px solid var(--color-line-subtle);
    text-decoration: none;
  }

  .hit__label {
    display: block;
    font-weight: var(--font-weight-semibold);
    line-height: 1.375rem;
    color: var(--color-ink);
  }

  .hit:hover .hit__label {
    color: var(--color-brand);
    text-decoration: underline;
  }

  .hit__sub {
    display: block;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
    color: var(--color-ink-muted);
  }
</style>
