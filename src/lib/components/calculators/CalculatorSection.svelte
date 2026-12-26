<script lang="ts">
  /** Abschnitt über die volle Breite zwischen Diagramm und Formel eines Rechners. */
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    /** Ein Satz zur Einordnung */
    intro?: string;
    /** Eigene Eingaben des Abschnitts, links neben dem Inhalt */
    inputs?: Snippet;
    children: Snippet;
  }

  let { title, intro, inputs, children }: Props = $props();

  const id = $props.id();
</script>

<section aria-labelledby={id}>
  <h2 {id}>{title}</h2>
  {#if intro}<p>{intro}</p>{/if}
  {#if inputs}
    <div class="split">
      <div>{@render inputs()}</div>
      <div>{@render children()}</div>
    </div>
  {:else}
    {@render children()}
  {/if}
</section>

<style>
  section {
    margin-top: 2.5rem;
  }

  h2 {
    margin: 0 0 0.5rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--color-line-head);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-heading);
    line-height: 1.625rem;
  }

  p {
    margin: 0 0 0.75rem;
    line-height: 1.5rem;
    color: var(--color-ink-muted);
  }

  .split {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  @media (min-width: 900px) {
    .split {
      grid-template-columns: 340px minmax(0, 1fr);
    }
  }
</style>
