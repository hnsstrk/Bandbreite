<script lang="ts">
  /**
   * Gemeinsamer Rahmen der zweiten Kopfzeile (`SectionRow`, `PathRow`): Höhe,
   * Fläche und die schmalen Blätter (`.list`), die aus ihr aufklappen.
   */
  import type { Snippet } from 'svelte';

  interface Props {
    children: Snippet;
  }

  let { children }: Props = $props();
</script>

<div class="row2">
  {@render children()}
</div>

<style>
  .row2 {
    position: relative;
    display: flex;
    align-items: stretch;
    height: 2.25rem;
    padding: 0 var(--page-gutter);
    border-bottom: 1px solid var(--color-line);
    background-color: var(--color-elevated);
  }

  .row2 :global(.hbtn) {
    height: 100%;
  }

  .row2 :global(.list) {
    left: var(--page-gutter);
    width: 21.25rem;
    padding: 0.5rem 0;
  }

  .row2 :global(.list--right) {
    left: auto;
    right: var(--page-gutter);
  }

  .row2 :global(.list a) {
    display: flex;
    align-items: center;
    min-height: 2.25rem;
    padding: 0.375rem 0.875rem;
    color: inherit;
    text-decoration: none;
  }

  .row2 :global(.list a:hover) {
    background-color: var(--color-elevated);
    color: var(--color-brand);
  }

  .row2 :global(.list a[aria-current]) {
    color: var(--color-brand-ink);
    font-weight: var(--font-weight-semibold);
  }

  @media (max-width: 63.99rem) {
    .row2 {
      height: 2.75rem;
      padding: 0;
    }

    .row2 :global(.list--full) {
      left: 0;
      right: 0;
      width: auto;
      border-width: 0 0 1px;
    }

    .row2 :global(.list a) {
      min-height: 2.75rem;
      padding-inline: var(--page-gutter);
    }
  }

  /* Klebt nur Zeile 1, brauchen die Blätter hier eine eigene Ebene. */
  @media (max-height: 43.74rem) {
    .row2 {
      z-index: 39;
    }
  }

  @media (min-width: 64rem) {
    .row2 :global(.list--full) {
      display: none;
    }
  }
</style>
