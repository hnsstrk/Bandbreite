<script lang="ts">
  /**
   * Lernziele eines Kapitels als Aufzählung. Die Ziele sind Satzteile und
   * vervollständigen den Einleitungssatz.
   */
  import MathText from './MathText.svelte';

  interface Props {
    goals: string[];
    /** Überschrift der Liste */
    title?: string;
    /** Überschriftenebene des Blocktitels */
    level?: 2 | 3;
    class?: string;
  }

  let { goals, title = 'Lernziele', level = 2, class: klass = '' }: Props = $props();

  const headingId = $props.id();
</script>

<section class="ui-goals {klass}" aria-labelledby={headingId}>
  <svelte:element this={`h${level}`} id={headingId} class="ui-goals__title">
    {title}
  </svelte:element>
  <p class="ui-goals__lead">Nach diesem Kapitel können Sie …</p>
  <ul class="ui-goals__list">
    {#each goals as goal (goal)}
      <li class="ui-goals__item"><MathText text={goal} /></li>
    {/each}
  </ul>
</section>

<style>
  .ui-goals {
    margin: 0;
  }

  .ui-goals__title {
    margin: 0 0 0.375rem;
    padding-top: 0.625rem;
    border-top: 1px solid var(--color-line-head);
    font-size: 1rem;
    font-weight: var(--font-weight-semibold);
    line-height: 1.375rem;
    color: var(--color-ink);
  }

  .ui-goals__lead {
    margin: 0 0 0.375rem;
  }

  .ui-goals__list {
    list-style: disc;
    margin: 0;
    padding-left: 1.25rem;
  }

  .ui-goals__item {
    margin: 0;
    line-height: 1.5rem;
    color: var(--color-ink);
  }
</style>
