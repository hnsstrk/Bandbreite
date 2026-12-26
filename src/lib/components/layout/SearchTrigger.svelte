<script lang="ts">
  /**
   * Auslöser der Befehlspalette: ab 64 rem ein schlichtes Feld mit Rahmen,
   * darunter eine Lupe. Das Tastenkürzel erscheint nur, wo eine Tastatur zu
   * erwarten ist (`hover: hover`).
   */
  import { browser } from '$app/environment';

  interface Props {
    /** Öffnet die Command-Palette. */
    onopen: () => void;
  }

  let { onopen }: Props = $props();

  let shortcut = $state('Strg K');

  $effect(() => {
    if (!browser) return;
    const isApple = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
    shortcut = isApple ? '⌘ K' : 'Strg K';
  });
</script>

<button
  type="button"
  class="search-trigger"
  onclick={onopen}
  aria-keyshortcuts="Control+K"
  aria-label={`Suche öffnen (${shortcut})`}
>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.35-4.35" />
  </svg>
  <span class="search-label">Suchen</span>
  <kbd class="search-kbd">{shortcut}</kbd>
</button>

<style>
  .search-trigger {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: var(--color-ink-muted);
    font: inherit;
    cursor: pointer;
  }

  .search-trigger:hover {
    color: var(--color-brand);
  }

  .search-trigger svg {
    width: 1.25rem;
    height: 1.25rem;
    flex-shrink: 0;
  }

  .search-label,
  .search-kbd {
    display: none;
  }

  .search-kbd {
    margin-left: auto;
    font-family: inherit;
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
    white-space: nowrap;
  }

  @media (min-width: 64rem) {
    .search-trigger {
      justify-content: flex-start;
      width: 13.125rem;
      height: 2rem;
      padding: 0 0.625rem;
      border: 1px solid var(--color-line-strong);
      border-radius: var(--radius-control);
    }

    .search-trigger svg {
      width: 1rem;
      height: 1rem;
    }

    .search-trigger:hover {
      border-color: var(--color-brand);
    }

    .search-label {
      display: inline;
    }
  }

  @media (hover: hover) and (min-width: 64rem) {
    .search-kbd {
      display: inline;
    }
  }
</style>
