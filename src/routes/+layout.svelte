<script lang="ts">
  import '../app.css';
  import { page } from '$app/state';
  import Header from '$lib/components/layout/Header.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import CommandPalette from '$lib/components/layout/CommandPalette.svelte';
  import Metadata from '$lib/components/ui/Metadata.svelte';
  import { searchDialog } from '$lib/components/layout/searchDialog.svelte';

  let { children } = $props();

  const title = $derived(page.data.title as string | undefined);
  const description = $derived(page.data.description as string | undefined);
</script>

<Metadata {title} {description} />

<div class="app-container">
  <a href="#main-content" class="skip-to-content">Zum Inhalt springen</a>
  <Header onsearch={() => searchDialog.show()} />

  <main id="main-content" class="main-content">
    {@render children()}
  </main>

  <Footer />
</div>

<CommandPalette bind:open={searchDialog.open} />

<style>
  .app-container {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    background-color: var(--color-bg-base);
    color: var(--color-text-primary);
    transition:
      background-color var(--transition-normal),
      color var(--transition-normal);
  }

  /* Der klebende Kopf (80 px) darf Sprungziele und den Tastaturfokus nicht
     verdecken (WCAG 2.4.11). */
  :global(html) {
    scroll-padding-top: 5.5rem;
  }

  /* Volle Viewportbreite, Seitenrand nur `--page-gutter` (0,75 rem). */
  .main-content {
    flex-grow: 1;
    width: 100%;
    padding: 1.25rem var(--page-gutter) 2.5rem;
  }

  .skip-to-content {
    position: absolute;
    left: -9999px;
    top: auto;
    width: 1px;
    height: 1px;
    overflow: hidden;
    z-index: 100;
  }

  .skip-to-content:focus {
    position: fixed;
    top: 0.5rem;
    left: 0.5rem;
    width: auto;
    height: auto;
    padding: 0.5rem 1rem;
    background-color: var(--color-bg-surface);
    color: var(--color-text-primary);
    border: 2px solid var(--color-border-focus);
    border-radius: var(--radius-sm);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    z-index: 100;
  }
</style>
