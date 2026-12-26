<script lang="ts">
  /** Zwei Felder nebeneinander, darunter Beiwerk und ein aufklappbarer Hintergrund. */
  import type { Snippet } from 'svelte';

  interface Props {
    fields: Snippet;
    /** Ergebnis, Schnellwahl oder Merksatz unter den Feldern */
    children?: Snippet;
    /** Überschrift des aufklappbaren Teils */
    summary: string;
    details: Snippet;
  }

  let { fields, children, summary, details }: Props = $props();
</script>

<div class="pair">{@render fields()}</div>
{@render children?.()}
<details>
  <summary>{summary}</summary>
  <div class="body">{@render details()}</div>
</details>

<style>
  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
    margin-bottom: 0.625rem;
  }

  details {
    margin-top: 0.625rem;
    font-size: var(--font-size-sm);
  }

  summary {
    width: fit-content;
    padding: 0.25rem 0;
    color: var(--color-brand);
    cursor: pointer;
  }

  .body {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.375rem 0;
    color: var(--color-ink-muted);
  }

  @media (max-width: 47.99rem) {
    summary {
      padding: 0.625rem 0;
    }
  }
</style>
