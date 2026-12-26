<script lang="ts">
  /**
   * Inhalt eines Kapitels als nummerierte Linkliste am Kapitelanfang. Beim
   * Lesen übernimmt „Auf dieser Seite" im klebenden Kopf, deshalb verfolgt die
   * Liste die Rollposition nicht.
   */
  export interface TocItem {
    /** ID des zugehörigen Überschriften-Elements */
    id: string;
    label: string;
    /** 2 = Kapitel, 3 = Unterabschnitt */
    level: 2 | 3;
  }

  interface Props {
    items: TocItem[];
    title?: string;
  }

  let { items, title = 'Inhalt' }: Props = $props();

  const headingId = $props.id();

  /** Unterabschnitte hängen am Kapitel davor. */
  const chapters = $derived(
    items.reduce<{ item: TocItem; children: TocItem[] }[]>((list, item) => {
      const last = list.at(-1);
      if (item.level === 3 && last) last.children.push(item);
      else list.push({ item, children: [] });
      return list;
    }, [])
  );
</script>

<nav class="toc" aria-labelledby={headingId}>
  <h2 class="toc__title" id={headingId}>{title}</h2>
  <ol>
    {#each chapters as { item, children } (item.id)}
      <li>
        <a href="#{item.id}">{item.label}</a>
        {#if children.length > 0}
          <ul>
            {#each children as child (child.id)}
              <li><a href="#{child.id}">{child.label}</a></li>
            {/each}
          </ul>
        {/if}
      </li>
    {/each}
  </ol>
</nav>

<style>
  .toc__title {
    margin: 0 0 0.375rem;
    padding-top: 0.625rem;
    border-top: 1px solid var(--color-line-head);
    font-size: 1rem;
    font-weight: var(--font-weight-semibold);
    line-height: 1.375rem;
    color: var(--color-ink);
  }

  ol,
  ul {
    margin: 0;
    padding-left: 1.5rem;
    line-height: 1.5rem;
  }

  ol {
    list-style: decimal;
  }

  ul {
    padding-left: 0;
    list-style: none;
  }

  li {
    margin: 0;
  }

  li::marker {
    color: var(--color-ink-subtle);
    font-variant-numeric: tabular-nums;
  }

  a {
    color: var(--color-brand);
    text-underline-offset: 2px;
    text-decoration: underline;
  }

  @media (pointer: coarse) {
    a {
      display: inline-block;
      padding-block: 0.375rem;
    }
  }
</style>
