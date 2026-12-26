<script lang="ts">
  import { getRelatedTopics } from '$lib/data/relations';

  interface Props {
    /** Pfad der aktuellen Seite. */
    href: string;
    /** Überschrift der Liste. */
    title?: string;
    /** Höchstzahl der Einträge. */
    max?: number;
  }

  let { href, title = 'Verwandte Themen', max = 6 }: Props = $props();

  const topics = $derived(getRelatedTopics(href, { max }));
</script>

{#if topics.length > 0}
  <section class="related" aria-labelledby="verwandte-themen">
    <h2 class="related__title" id="verwandte-themen">{title}</h2>
    <ul class="related__list">
      {#each topics as topic (topic.node.id)}
        <li class="related__row">
          <a class="related__link" href={topic.node.href}>{topic.node.label}</a>
          <span class="related__reason">{topic.reason}</span>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .related {
    container-type: inline-size;
    margin-top: 2.5rem;
  }

  .related__title {
    margin: 0;
    padding: 0.625rem 0 0.375rem;
    border-top: 1px solid var(--color-line-head);
    font-size: 1.25rem;
    font-weight: var(--font-weight-semibold);
    line-height: 1.625rem;
    color: var(--color-ink);
  }

  .related__list {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    column-gap: 2rem;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .related__row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 0.875rem;
    padding: 0.375rem 0;
    border-bottom: 1px solid var(--color-line-subtle);
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
  }

  .related__link {
    color: var(--color-brand);
    text-underline-offset: 2px;
    text-decoration: underline;
  }

  .related__reason {
    color: var(--color-ink-muted);
  }

  @media (pointer: coarse) {
    .related__link {
      padding-block: 0.625rem;
    }
  }

  /* Neben den Quellen eine Spalte, unter einem Rechner oder einer Liste zwei. */
  @container (min-width: 900px) {
    .related__list {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
