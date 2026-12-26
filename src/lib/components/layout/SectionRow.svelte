<script lang="ts">
  /**
   * Zweite Kopfzeile: die Geschwister der aktuellen Seite.
   *
   * Auf Ebene 3 steht links das Kapitel mit seinem Schalter, rechts „Auf dieser
   * Seite". Reicht die Breite nicht, scrollt die Liste seitlich, der aktuelle
   * Eintrag bleibt im Blick und „Alle n" öffnet sie als Blatt. Unter 64 rem
   * wird daraus ein einziger Schalter „Kapitel › Seite".
   */
  import { tick } from 'svelte';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { groupNodes, normalizeHref, type NavNode } from '$lib/data/navigation';
  import type { HeaderSheets, SheetId } from './headerLogic.svelte';
  import type { SectionRowModel } from './navRows';
  import type { PageSections } from './pageSections.svelte';
  import HeaderRow from './HeaderRow.svelte';
  import SectionsMenu from './SectionsMenu.svelte';

  interface Props {
    row: SectionRowModel;
    sheets: HeaderSheets;
    sections: PageSections;
    pathname: string;
  }

  let { row, sheets, sections, pathname }: Props = $props();

  const path = $derived(normalizeHref(pathname));
  const groups = $derived(groupNodes(row.entries));

  let listElement = $state<HTMLElement | null>(null);
  let overflowing = $state(false);
  let listWidth = $state(0);

  // Nach Seitenwechsel oder Breitenänderung: Überlauf feststellen und den
  // aktuellen Eintrag in den sichtbaren Teil rücken.
  $effect(() => {
    const list = listElement;
    if (!list || !path || !listWidth) return;
    void tick().then(() => {
      overflowing = list.scrollWidth > list.clientWidth + 1;
      const active = list.querySelector<HTMLElement>('[aria-current]');
      if (active) list.scrollLeft = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
    });
  });

  const current = (node: NavNode) => (node.href === path ? 'page' : undefined);
  /** Das Kapitel ist im Kapitelblatt auch dann markiert, wenn eine Unterseite offen ist. */
  const currentChapter = (node: NavNode) => current(node) ?? (node.id === row.chapter?.id ? 'true' : undefined);
</script>

{#snippet trigger(id: SheetId, text: string)}
  <button
    type="button"
    class="hbtn"
    class:chapter={id === 'kapitel'}
    class:more={id === 'geschwister'}
    class:mobile={id === 'mobil'}
    aria-expanded={sheets.open === id}
    aria-controls="kopf-{id}"
    onclick={(event) => sheets.toggle(id, event.currentTarget)}
  >
    <span class="label">{text}</span>
    <Icon name="chevron-down" size={14} />
  </button>
{/snippet}

<HeaderRow>
  {#if row.chapter}
    {@render trigger('kapitel', row.chapter.label)}
  {/if}

  <nav class="siblings" aria-label={row.owner.label} bind:this={listElement} bind:clientWidth={listWidth}>
    <a href={row.owner.href} aria-current={current(row.owner)}>Überblick</a>
    {#each groups as group, index (group.label)}
      {#if index > 0}<span class="divider" aria-hidden="true"></span>{/if}
      {#each group.nodes as node (node.id)}
        <a href={node.href} aria-current={current(node)}>{node.short ?? node.label}</a>
      {/each}
    {/each}
  </nav>

  {#if overflowing}
    {@render trigger('geschwister', `Alle ${row.entries.length}`)}
  {/if}

  <SectionsMenu {sheets} {sections} />

  {@render trigger('mobil', `${row.owner.label} › ${row.current?.short ?? row.current?.label ?? 'Überblick'}`)}

  {#if row.chapter}
    <nav class="sheet list" id="kopf-kapitel" aria-label="Kapitel" hidden={sheets.open !== 'kapitel'}>
      {#each row.chapters as node (node.id)}
        <a href={node.href} aria-current={currentChapter(node)}>{node.label}</a>
      {/each}
    </nav>
  {/if}

  {#if overflowing}
    <nav
      class="sheet list list--right"
      id="kopf-geschwister"
      aria-label="Alle Seiten in {row.owner.label}"
      hidden={sheets.open !== 'geschwister'}
    >
      {#each row.entries as node (node.id)}
        <a href={node.href} aria-current={current(node)}>{node.label}</a>
      {/each}
    </nav>
  {/if}

  <nav class="sheet list list--full" id="kopf-mobil" aria-label={row.owner.label} hidden={sheets.open !== 'mobil'}>
    <a href={row.owner.href} aria-current={current(row.owner)}>Überblick</a>
    {#each row.entries as node (node.id)}
      <a href={node.href} aria-current={current(node)}>{node.label}</a>
    {/each}
    {#if sections.items.length > 1}
      <p class="list__title">Auf dieser Seite</p>
      {#each sections.items as item (item.id)}
        <a href="#{item.id}" aria-current={item.id === sections.activeId ? 'location' : undefined}>{item.label}</a>
      {/each}
    {/if}
  </nav>
</HeaderRow>

<style>
  .chapter,
  .more {
    flex: none;
  }

  .chapter {
    padding-left: 0;
    border-right: 1px solid var(--color-line);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .more {
    border-left: 1px solid var(--color-line);
  }

  .mobile {
    display: none;
  }

  .label {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .siblings {
    position: relative;
    display: flex;
    flex: 0 1 auto;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .siblings a {
    display: flex;
    align-items: center;
    padding: 0 0.6875rem;
    color: var(--color-ink-muted);
    text-decoration: none;
    white-space: nowrap;
  }

  .siblings a:hover {
    color: var(--color-brand);
  }

  .siblings a[aria-current] {
    color: var(--color-brand-ink);
    font-weight: var(--font-weight-semibold);
    background-color: var(--color-surface);
    box-shadow: inset 0 -2px 0 var(--color-brand);
  }

  .divider {
    flex: none;
    align-self: center;
    height: 1rem;
    margin: 0 0.25rem;
    border-left: 1px solid var(--color-line-strong);
  }

  .list__title {
    margin: 0.75rem 0 0;
    padding: 0 var(--page-gutter);
    font-size: 0.8125rem;
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink-subtle);
  }

  @media (max-width: 63.99rem) {
    .siblings,
    .chapter,
    .more {
      display: none;
    }

    .mobile {
      display: flex;
      justify-content: space-between;
      width: 100%;
      padding: 0 var(--page-gutter);
      font-weight: var(--font-weight-medium);
      color: var(--color-ink);
    }
  }
</style>
