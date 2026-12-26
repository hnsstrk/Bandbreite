<script lang="ts">
  /**
   * Tafel „Alle Seiten": der ganze Baum auf einen Blick.
   *
   * Ab 64 rem drei Spalten — Spektrum und Nachschlagen, Rechnen nach Gruppen,
   * Verstehen nach Kapiteln. Darunter eine Spalte, in der nur der aktuelle
   * Bereich offen ist; die übrigen öffnet ihr Schalter.
   */
  import Icon from '$lib/components/ui/Icon.svelte';
  import { NAV_AREAS, getNavTrail, groupNodes, normalizeHref, type NavNode } from '$lib/data/navigation';
  import { entriesOf } from './navRows';

  interface Props {
    open: boolean;
    pathname: string;
  }

  let { open, pathname }: Props = $props();

  interface Block {
    label: string;
    href?: string;
    nodes: NavNode[];
  }

  /** Unterteilung eines Bereichs: Kapitel, Rechnergruppen oder eine Liste. */
  function blocksOf(area: NavNode): Block[] {
    const nodes = entriesOf(area);
    const chapters = nodes.filter((node) => entriesOf(node).length > 0);
    if (chapters.length === 0) return groupNodes(nodes);
    const single = nodes.filter((node) => entriesOf(node).length === 0);
    return [
      ...chapters.map((node) => ({ label: node.label, href: node.href, nodes: entriesOf(node) })),
      { label: 'Weitere Kapitel', nodes: single }
    ];
  }

  const areas = NAV_AREAS.map((area) => ({ area, blocks: blocksOf(area) }));

  const path = $derived(normalizeHref(pathname));
  const currentArea = $derived(getNavTrail(path)[0]?.id);

  /** Von Hand umgeschaltete Bereiche der einspaltigen Fassung. */
  const toggled = $state<Record<string, boolean>>({});

  const isOpen = (id: string) => toggled[id] ?? id === currentArea;

  const current = (href: string) => (href === path ? 'page' : undefined);
</script>

<nav class="sheet panel" id="kopf-seiten" aria-label="Alle Seiten" hidden={!open}>
  {#each areas as { area, blocks } (area.id)}
    <section class="area area--{area.id}" class:area--open={isOpen(area.id)}>
      <div class="area__head">
        <h2><a href={area.href} aria-current={current(area.href)}>{area.label}</a></h2>
        {#if blocks.length > 0 && blocks[0].nodes.length > 0}
          <button
            type="button"
            class="hbtn area__toggle"
            aria-expanded={isOpen(area.id)}
            aria-controls="kopf-seiten-{area.id}"
            aria-label="Seiten in {area.label}"
            onclick={() => (toggled[area.id] = !isOpen(area.id))}
          >
            <Icon name="chevron-down" size={18} />
          </button>
        {/if}
      </div>
      <div class="area__blocks" id="kopf-seiten-{area.id}">
        {#each blocks as block (block.label)}
          <div class="block">
            {#if block.href}
              <h3><a href={block.href} aria-current={current(block.href)}>{block.label}</a></h3>
            {:else if block.label}
              <h3>{block.label}</h3>
            {/if}
            <ul>
              {#each block.nodes as node (node.id)}
                <li><a href={node.href} aria-current={current(node.href)}>{node.label}</a></li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>
    </section>
  {/each}
</nav>

<style>
  .panel {
    left: 0;
    right: 0;
    display: grid;
    grid-template-columns: 1fr 1fr 2.2fr;
    grid-template-rows: auto 1fr;
    gap: 0 2rem;
    padding: 1.25rem var(--page-gutter) 1.75rem;
    border-width: 0 0 1px;
  }

  .area--spektrum,
  .area--datenbanken {
    grid-column: 1;
  }

  .area--rechner {
    grid-column: 2;
    grid-row: 1 / 3;
  }

  .area--wissen {
    grid-column: 3;
    grid-row: 1 / 3;
  }

  .area__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.5rem;
    padding-top: 0.5rem;
    border-top: 1px solid var(--color-line-head);
  }

  .area__toggle {
    display: none;
  }

  .area--wissen .area__blocks {
    columns: 3;
    column-gap: 2rem;
  }

  .block {
    break-inside: avoid;
    padding-bottom: 0.75rem;
  }

  h2,
  h3 {
    margin: 0;
    font-weight: var(--font-weight-semibold);
  }

  h2 {
    font-size: 1rem;
  }

  h3 {
    font-size: 0.8125rem;
    color: var(--color-ink-subtle);
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  a {
    color: inherit;
    text-decoration: none;
  }

  li a {
    display: block;
    padding: 0.25rem 0;
  }

  a:hover {
    color: var(--color-brand);
  }

  a[aria-current] {
    color: var(--color-brand-ink);
    font-weight: var(--font-weight-semibold);
  }

  @media (max-width: 63.99rem) {
    .panel {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: none;
      padding-block: 0 1rem;
      max-height: calc(100dvh - 6rem);
    }

    .area--rechner,
    .area--wissen,
    .area--spektrum,
    .area--datenbanken {
      grid-column: 1;
      grid-row: auto;
    }

    .area__head {
      margin: 0;
      padding: 0;
      border-top: 0;
      border-bottom: 1px solid var(--color-line);
    }

    h2 {
      flex: 1;
    }

    h2 a,
    h3 a,
    li a {
      display: flex;
      align-items: center;
      min-height: 2.75rem;
      padding: 0;
    }

    .area__toggle {
      display: inline-flex;
      justify-content: center;
      width: 2.75rem;
      height: 2.75rem;
      margin-right: calc(-1 * var(--page-gutter));
      padding: 0;
    }

    .area__toggle[aria-expanded='true'] :global(svg) {
      transform: rotate(180deg);
    }

    .area__blocks {
      display: none;
      padding: 0.5rem 0;
    }

    .area--wissen .area__blocks {
      columns: 1;
    }

    .area--open .area__blocks {
      display: block;
    }
  }
</style>
