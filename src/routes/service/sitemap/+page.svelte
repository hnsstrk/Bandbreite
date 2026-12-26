<script lang="ts">
  /**
   * Alle Seiten mit Beschreibung, gegliedert wie das Menü. Quelle ist der
   * Navigationsbaum; die Lernpfade kommen über `entriesOf` dazu.
   */
  import { entriesOf } from '$lib/components/layout/navRows';
  import PageHero from '$lib/components/ui/PageHero.svelte';
  import RelatedTopics from '$lib/components/ui/RelatedTopics.svelte';
  import { NAV_TREE, findNode, type NavNode } from '$lib/data/navigation';

  const HREF = '/service/sitemap/';
  const hub = findNode(HREF);
</script>

{#snippet branch(nodes: NavNode[])}
  <ul>
    {#each nodes as node (node.id)}
      {@const pages = entriesOf(node)}
      <li>
        <a href={node.href}>{node.label}</a>
        {#if node.description}<p>{node.description}</p>{/if}
        {#if pages.length > 0}{@render branch(pages)}{/if}
      </li>
    {/each}
  </ul>
{/snippet}

<PageHero title={hub?.label ?? 'Sitemap'} lead={hub?.description} />

<nav class="sitemap" aria-label="Alle Seiten mit Beschreibung">
  {#each NAV_TREE as root (root.id)}
    {@const pages = entriesOf(root)}
    <section aria-labelledby="sitemap-{root.id}">
      <h2 id="sitemap-{root.id}"><a href={root.href}>{root.label}</a></h2>
      <p>{root.description}</p>
      {#if pages.length > 0}{@render branch(pages)}{/if}
    </section>
  {/each}
</nav>

<RelatedTopics href={HREF} />

<style>
  .sitemap {
    margin-top: 1.5rem;
  }

  section {
    margin-bottom: 1.75rem;
    padding-top: 0.625rem;
    border-top: 1px solid var(--color-line-head);
  }

  h2 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: var(--font-weight-semibold);
    line-height: 1.625rem;
  }

  h2 a {
    color: var(--color-ink);
    text-decoration: none;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  section > :global(ul) {
    margin-top: 0.75rem;
  }

  p {
    margin: 0;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
    color: var(--color-ink-muted);
  }

  li {
    padding: 0.375rem 0;
    break-inside: avoid;
  }

  li a {
    font-weight: var(--font-weight-medium);
    line-height: 1.5rem;
    color: var(--color-brand);
    text-decoration: none;
  }

  a:hover {
    text-decoration: underline;
  }

  li > :global(ul) {
    margin: 0.25rem 0 0;
    padding-left: 0.875rem;
    border-left: 1px solid var(--color-line);
  }

  @media (min-width: 48rem) {
    section > :global(ul) {
      columns: 2;
      column-gap: 2rem;
    }
  }

  @media (min-width: 80rem) {
    section > :global(ul) {
      columns: 3;
    }
  }
</style>
