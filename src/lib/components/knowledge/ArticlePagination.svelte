<script lang="ts">
  /**
   * Blättern am Kapitelende. Links steht das vorherige Kapitel, beim ersten
   * die Übersicht; rechts das nächste. Reihenfolge und Zugehörigkeit stammen
   * aus dem Navigationsbaum.
   */
  import { getHubChildren, getParent, normalizeHref } from '$lib/data/navigation';

  interface Props {
    href: string;
  }

  let { href }: Props = $props();

  const parent = $derived(getParent(href));
  /** Die Lernpfade stehen in „Verstehen“ vorn, sind aber kein Kapitel. */
  const pages = $derived(
    parent ? getHubChildren(parent.href).filter((node) => node.href !== '/wissen/lernpfade/') : []
  );
  const index = $derived(pages.findIndex((node) => node.href === normalizeHref(href)));
  const prev = $derived(index > 0 ? pages[index - 1] : undefined);
  const next = $derived(index >= 0 ? pages[index + 1] : undefined);
</script>

{#if parent}
  <nav class="pager" aria-label="Kapitelnavigation">
    <a href={(prev ?? parent).href}>
      <small>{prev ? 'Vorheriges Kapitel' : 'Überblick'}</small>
      <span aria-hidden="true">←</span>
      {(prev ?? parent).label}
    </a>
    {#if next}
      <a class="pager__next" href={next.href}>
        <small>Nächstes Kapitel</small>
        {next.label}
        <span aria-hidden="true">→</span>
      </a>
    {/if}
  </nav>
{/if}

<style>
  .pager {
    display: grid;
    grid-template-columns: 1fr 1fr;
    margin-top: 2.5rem;
    border-top: 1px solid var(--color-line-head);
    border-bottom: 1px solid var(--color-line);
  }

  .pager a {
    padding: 0.625rem 0;
    font-size: 1rem;
    font-weight: var(--font-weight-semibold);
    line-height: 1.375rem;
    color: var(--color-brand);
    text-decoration: none;
  }

  .pager a:hover {
    text-decoration: underline;
  }

  .pager__next {
    border-left: 1px solid var(--color-line);
    text-align: right;
  }

  small {
    display: block;
    font-size: 0.8125rem;
    font-weight: var(--font-weight-normal);
    line-height: 1.125rem;
    color: var(--color-ink-muted);
  }
</style>
