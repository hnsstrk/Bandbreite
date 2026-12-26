<script lang="ts">
  /**
   * Einstiegsliste einer Übersicht: Name als Link, daneben ein Satz, dazwischen
   * 1-px-Linien. Tragen die Knoten eine Gruppe (Rechner), steht sie als
   * Überschrift darüber. Kapitel nennen zusätzlich ihre Unterseiten.
   */
  import { entriesOf } from '$lib/components/layout/navRows';
  import { groupNodes, type NavNode } from '$lib/data/navigation';

  interface Props {
    items: NavNode[];
    /** Beschriftung der Liste für Screenreader */
    label: string;
  }

  let { items, label }: Props = $props();

  const groups = $derived(groupNodes(items));
</script>

{#each groups as group (group.label)}
  <section class="hub-group" aria-label={group.label || label}>
    {#if group.label}<h2 class="hub-group__title">{group.label}</h2>{/if}
    <ul class="hub-list">
      {#each group.nodes as item (item.id)}
        {@const pages = entriesOf(item)}
        <li class="hub-list__row">
          <a class="hub-list__name" href={item.href}>{item.label}</a>
          <div class="hub-list__text">
            <p>{item.description}</p>
            {#if pages.length > 0}
              <ul class="hub-list__pages">
                {#each pages as page (page.id)}
                  <li><a href={page.href}>{page.label}</a></li>
                {/each}
              </ul>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/each}

<style>
  .hub-group {
    margin-top: 1.5rem;
  }

  .hub-group__title {
    margin: 0;
    padding: 0.625rem 0 0.375rem;
    border-top: 1px solid var(--color-line-head);
    font-size: 1rem;
    font-weight: var(--font-weight-semibold);
    line-height: 1.375rem;
    color: var(--color-ink);
  }

  .hub-list,
  .hub-list__pages {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .hub-list {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    column-gap: 2rem;
  }

  .hub-list__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0 1.25rem;
    align-content: start;
    padding: 0.625rem 0;
    border-top: 1px solid var(--color-line-subtle);
  }

  .hub-list__name {
    font-weight: var(--font-weight-semibold);
    line-height: 1.5rem;
    color: var(--color-ink);
    text-decoration: none;
  }

  .hub-list__name:hover {
    color: var(--color-brand);
    text-decoration: underline;
  }

  .hub-list__text p {
    margin: 0;
    font-size: var(--font-size-sm);
    line-height: 1.5rem;
    color: var(--color-ink-muted);
  }

  .hub-list__pages {
    display: flex;
    flex-wrap: wrap;
    gap: 0 1rem;
    font-size: var(--font-size-sm);
    line-height: 1.75rem;
  }

  .hub-list__pages a {
    color: var(--color-brand);
    text-decoration: none;
  }

  .hub-list__pages a:hover {
    text-decoration: underline;
  }

  @media (min-width: 40rem) {
    .hub-list__row {
      grid-template-columns: 13rem minmax(0, 1fr);
    }
  }

  @media (min-width: 64rem) {
    .hub-list {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 39.99rem) {
    .hub-list__name {
      padding: 0.375rem 0;
    }

    .hub-list__pages {
      line-height: 2.5rem;
    }
  }
</style>
