<script lang="ts">
  /** Gruppe von Eingabezeilen mit Überschrift. */
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    children: Snippet;
  }

  let { title, children }: Props = $props();
</script>

<fieldset class="calc-group">
  <legend>{title}</legend>
  {@render children()}
</fieldset>

<style>
  .calc-group {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  :global(.calc-group + .calc-group) {
    margin-top: 0.5rem;
    padding-top: 0.375rem;
    border-top: 1px solid var(--color-line-subtle);
  }

  /* `float` nimmt die Legende aus der Rahmenlinie des Feldsatzes heraus. */
  legend {
    float: left;
    width: 100%;
    margin-bottom: 0.125rem;
    padding: 0;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    line-height: 1.375rem;
    color: var(--color-ink);
  }

  legend + :global(*) {
    clear: both;
  }
</style>
