<script lang="ts">
  import { FOOTER_NODES } from '$lib/data/navigation';
</script>

<footer class="footer">
  <span>Bandbreite</span>
  <nav class="footer__links" aria-label="Fußzeile">
    {#each FOOTER_NODES as node (node.id)}
      <a href={node.href}>{node.label}</a>
    {/each}
    <a href="https://github.com/hnsstrk/Bandbreite" target="_blank" rel="noopener noreferrer">
      GitHub <span class="sr-only">(öffnet in neuem Tab)</span>
    </a>
  </nav>
</footer>

<style>
  /* Eine Zeile, eine Linie — mehr braucht der Fuß eines Datenblatts nicht. */
  .footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 1.25rem;
    margin-top: auto;
    padding: 0.5rem var(--page-gutter);
    border-top: 1px solid var(--color-line);
    font-size: 0.8125rem;
    color: var(--color-ink-muted);
  }

  .footer__links {
    display: flex;
    flex-wrap: wrap;
    gap: 0 1.25rem;
  }

  .footer a {
    display: inline-flex;
    align-items: center;
    min-height: 1.75rem;
    color: inherit;
    text-underline-offset: 2px;
    text-decoration: underline;
  }

  .footer a:hover {
    color: var(--color-brand);
  }

  @media (max-width: 63.99rem) {
    .footer a {
      min-height: 2.75rem;
    }
  }
</style>
