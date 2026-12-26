<script lang="ts">
  /**
   * Ein Streifen des Artikelrasters: Text über sieben Spalten, daneben der
   * Rand über fünf. Unter 900 px Artikelbreite steht der Rand unter dem Text.
   */
  import type { Snippet } from 'svelte';

  interface Props {
    /** Fließtext, Formeln, Begriffslisten. */
    children: Snippet;
    /** Formelgrößen, Merksätze, kleine Tabellen. */
    side?: Snippet;
  }

  let { children, side }: Props = $props();
</script>

<div class="band">
  <div class="band__text prose">{@render children()}</div>
  {#if side}<div class="band__side">{@render side()}</div>{/if}
</div>

<style>
  .band {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem 1.5rem;
    margin-top: 0.75rem;
  }

  .band__text,
  .band__text > :global(:is(p, ul, ol)) {
    color: var(--color-ink);
    line-height: 1.5rem;
  }

  .band__text > :global(* + *) {
    margin-top: 0.75rem;
  }

  .band__side {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    min-width: 0;
  }

  .band :global(.ui-callout) {
    margin-block: 0;
  }

  .band__text > :global(* + .ui-callout) {
    margin-top: 1rem;
  }

  @container article (min-width: 900px) {
    .band {
      grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
      align-items: start;
    }
  }
</style>
