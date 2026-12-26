<script lang="ts">
  /**
   * Liste der Glossarbegriffe, nach Anfangsbuchstaben gruppiert.
   *
   * Jeder Begriff trägt eine Anker-ID (`#dbm`) und ist damit direkt
   * verlinkbar; die Verweise zeigen auf Rechner, Kapitel oder andere Begriffe.
   */
  import MathText from '$lib/components/ui/MathText.svelte';
  import { findNode } from '$lib/data/navigation';
  import { categoryLabel, findGlossaryEntry, groupByLetter, type GlossaryEntry } from '$lib/data/glossary';

  interface Props {
    entries: GlossaryEntry[];
  }

  let { entries }: Props = $props();

  let groups = $derived(groupByLetter(entries));

  /** Beschriftung eines Verweises: Seitentitel oder Begriff des Ankers. */
  function relatedLabel(href: string): string {
    if (href.startsWith('#')) {
      return findGlossaryEntry(href.slice(1))?.term ?? href.slice(1);
    }
    return findNode(href)?.label ?? href;
  }
</script>

{#if entries.length === 0}
  <p class="glossary__empty">
    Kein Begriff passt zu dieser Suche. Andere Schreibweise probieren oder den Filter zurücksetzen.
  </p>
{:else}
  {#each groups as group (group.letter)}
    <section class="glossary__group" aria-labelledby="buchstabe-{group.letter}">
      <h2 class="glossary__letter" id="buchstabe-{group.letter}">{group.letter}</h2>
      <dl class="glossary__list">
        {#each group.entries as entry (entry.id)}
          <div class="glossary__entry" id={entry.id}>
            <dt class="glossary__term">
              <a class="glossary__anchor" href="#{entry.id}" aria-label="Link zu {entry.term}">
                {entry.term}
              </a>
              <span class="glossary__unit">
                {categoryLabel(entry.category)}{#if entry.unit}, Einheit {entry.unit}{/if}
              </span>
            </dt>
            <dd class="glossary__body">
              <p class="glossary__short"><MathText text={entry.short} /></p>
              {#if entry.long}
                <p class="glossary__long"><MathText text={entry.long} /></p>
              {/if}
            </dd>
            <dd class="glossary__side">
              {#if entry.formula}
                <p class="glossary__formula"><MathText text={entry.formula} /></p>
              {/if}
              {#if entry.related.length > 0}
                <p class="glossary__related">
                  <span class="glossary__related-label">Verwandt:</span>
                  {#each entry.related as href, index (href)}
                    <a {href}>{relatedLabel(href)}</a>{#if index < entry.related.length - 1}<span aria-hidden="true"
                        >·</span
                      >{/if}
                  {/each}
                </p>
              {/if}
              {#if entry.source}
                <p class="glossary__source">Quelle: {entry.source}</p>
              {/if}
            </dd>
          </div>
        {/each}
      </dl>
    </section>
  {/each}
{/if}

<style>
  .glossary__empty {
    color: var(--color-ink-muted);
  }

  .glossary__group {
    margin-bottom: 1rem;
  }

  .glossary__letter {
    margin: 0;
    padding-bottom: 0.25rem;
    border-bottom: 1px solid var(--color-line-head);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
    scroll-margin-top: 5rem;
  }

  .glossary__list {
    margin: 0;
  }

  /* Drei Spalten: Begriff, Erklärung, Formel und Verweise */
  .glossary__entry {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.25rem 1.5rem;
    padding-block: 0.625rem;
    border-bottom: 1px solid var(--color-line-subtle);
    font-size: var(--font-size-sm);
    line-height: 1.375rem;
    scroll-margin-top: 5rem;
  }

  .glossary__entry:target {
    background-color: var(--color-brand-soft);
  }

  .glossary__anchor {
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
    text-decoration: none;
  }

  .glossary__anchor:hover {
    text-decoration: underline;
  }

  .glossary__unit {
    display: block;
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-normal);
    line-height: 1.125rem;
    color: var(--color-ink-subtle);
  }

  dd {
    min-width: 0;
    margin: 0;
  }

  dd p {
    max-width: 48rem;
    margin: 0;
    color: var(--color-ink-muted);
  }

  .glossary__short {
    color: var(--color-ink);
  }

  .glossary__formula {
    color: var(--color-ink);
    overflow-wrap: break-word;
  }

  .glossary__related {
    display: flex;
    flex-wrap: wrap;
    gap: 0 0.375rem;
  }

  .glossary__related a {
    color: var(--color-brand);
  }

  .glossary__source {
    font-size: var(--font-size-xs);
    line-height: 1.125rem;
    color: var(--color-ink-subtle);
  }

  @media (min-width: 768px) {
    .glossary__entry {
      grid-template-columns: 11rem minmax(0, 1fr);
    }

    .glossary__side {
      grid-column: 2;
    }
  }

  @media (min-width: 1024px) {
    .glossary__entry {
      grid-template-columns: 14rem minmax(0, 3fr) minmax(0, 2fr);
    }

    .glossary__side {
      grid-column: 3;
    }
  }
</style>
