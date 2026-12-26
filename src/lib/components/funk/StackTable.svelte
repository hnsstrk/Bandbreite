<script lang="ts">
  /**
   * Rahmen einer Nachschlagetabelle (`class="data-table"`): breit eine normale
   * Tabelle, unter 768 px je Zeile ein Block. Dort steht `data-label` als
   * Spaltenname über dem Wert; Zellen der Klasse `wide` gehen über die ganze Breite.
   */
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<div class="table-scroll stack">{@render children()}</div>

<style>
  .stack :global(caption) {
    padding-bottom: 0.5rem;
    text-align: left;
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  @media (max-width: 767px) {
    .stack :global(thead) {
      display: none;
    }

    .stack :global(:is(table, caption, tbody)) {
      display: block;
    }

    .stack :global(tbody tr) {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
      gap: 0.25rem 0.75rem;
      padding-block: 0.625rem;
      border-bottom: 1px solid var(--color-line-subtle);
    }

    .stack :global(tbody tr :is(th, td)) {
      min-width: 0;
      padding: 0;
      border: 0;
      white-space: normal;
    }

    .stack :global(tbody tr.is-current) {
      background: var(--color-brand-soft);
    }

    .stack :global(tbody tr :is(th, .wide)) {
      grid-column: 1 / -1;
    }

    .stack :global(tbody th) {
      font-weight: var(--font-weight-semibold);
    }

    .stack :global([data-label]::before) {
      content: attr(data-label);
      display: block;
      font-size: var(--font-size-xs);
      color: var(--color-ink-subtle);
    }
  }
</style>
