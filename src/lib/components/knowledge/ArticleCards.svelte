<script lang="ts">
  /**
   * Gleichrangige Begriffe nebeneinander (Radartypen, Ausbreitungsmodi,
   * Schichten): so viele Spalten, wie die Breite trägt, getrennt durch Linien.
   * Die Kartentitel sind Überschriften eine Ebene unter dem umgebenden Abschnitt.
   */
  import MathText from '$lib/components/ui/MathText.svelte';
  import type { CardsBlock } from '$lib/content/types';
  import { subscriptHtml } from '$lib/utils/subscript';

  interface Props {
    block: CardsBlock;
    /** Überschriftenebene der Kartentitel */
    level: 3 | 4;
  }

  let { block, level }: Props = $props();
</script>

<ul class="cards">
  {#each block.items as item (item.title)}
    <li class="card-item">
      <svelte:element this={`h${level}`} class="card-item__title">{item.title}</svelte:element>
      {#if item.subtitle}
        <p class="card-item__subtitle"><MathText text={item.subtitle} /></p>
      {/if}
      {#if item.html}
        <p class="card-item__text">{@html subscriptHtml(item.html)}</p>
      {/if}
      {#if item.facts?.length}
        <dl class="card-item__facts">
          {#each item.facts as fact (fact.label)}
            <div class="card-item__fact">
              <dt><MathText text={fact.label} /></dt>
              <dd>{@html subscriptHtml(fact.value)}</dd>
            </div>
          {/each}
        </dl>
      {/if}
      {#if item.points?.length}
        <ul class="card-item__points">
          {#each item.points as point (point)}
            <li>{@html subscriptHtml(point)}</li>
          {/each}
        </ul>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
    gap: 1rem 1.5rem;
    list-style: none;
    padding: 0;
  }

  .card-item {
    margin: 0;
    padding-top: 0.5rem;
    border-top: 1px solid var(--color-line-strong);
  }

  .card-item__title {
    margin: 0;
    font-size: 1rem;
    font-weight: var(--font-weight-semibold);
    line-height: 1.375rem;
    color: var(--color-ink);
  }

  .card-item__subtitle {
    margin: 0;
    font-size: 0.8125rem;
    color: var(--color-ink-subtle);
  }

  .card-item__text {
    margin: 0.25rem 0 0;
    line-height: 1.5rem;
    color: var(--color-ink);
  }

  .card-item__facts {
    margin: 0.5rem 0 0;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
  }

  .card-item__fact {
    display: grid;
    grid-template-columns: 7rem minmax(0, 1fr);
    gap: 0.75rem;
    padding: 0.25rem 0;
    border-top: 1px solid var(--color-line-subtle);
  }

  .card-item__fact dt {
    color: var(--color-ink-subtle);
  }

  .card-item__fact dd {
    margin: 0;
    color: var(--color-ink);
  }

  .card-item__points {
    margin: 0.5rem 0 0;
    padding-left: 1.125rem;
    list-style: disc;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
    color: var(--color-ink-muted);
  }
</style>
