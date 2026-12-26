<script lang="ts">
  /**
   * Datentabelle eines Wissen-Kapitels. Zellen dürfen Inline-HTML aus dem
   * Projektinhalt enthalten (sub/sup/strong). Scrollt bei Überbreite in sich selbst.
   */
  import MathText from '$lib/components/ui/MathText.svelte';
  import type { TableBlock } from '$lib/content/types';
  import { subscriptHtml } from '$lib/utils/subscript';

  interface Props {
    block: TableBlock;
  }

  let { block }: Props = $props();

  const isMono = (index: number) => block.monoColumns?.includes(index) ?? false;
</script>

<div class="table-scroll">
  <table class="article-table">
    {#if block.caption}
      <caption><MathText text={block.caption} /></caption>
    {/if}
    <thead>
      <tr>
        {#each block.columns as column, i (i)}
          <th scope="col">{@html subscriptHtml(column)}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each block.rows as row, r (r)}
        <tr>
          {#each row as cell, c (c)}
            {#if c === 0}
              <th scope="row">{@html subscriptHtml(cell)}</th>
            {:else}
              <td class:mono={isMono(c)}>{@html subscriptHtml(cell)}</td>
            {/if}
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .article-table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
    font-variant-numeric: tabular-nums;
  }

  .article-table caption {
    padding-bottom: 0.375rem;
    text-align: left;
    font-size: 0.8125rem;
    color: var(--color-ink-muted);
  }

  .article-table th,
  .article-table td {
    padding: 0.375rem 0.75rem 0.375rem 0;
    border-bottom: 1px solid var(--color-line-subtle);
    text-align: left;
    vertical-align: top;
  }

  .article-table :is(th, td):last-child {
    padding-right: 0;
  }

  .article-table thead th {
    padding-top: 0;
    border-bottom-color: var(--color-line-head);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    line-height: 1rem;
    vertical-align: bottom;
    color: var(--color-ink-subtle);
  }

  .article-table tbody th {
    font-weight: var(--font-weight-medium);
    color: var(--color-ink);
  }

  .article-table td {
    color: var(--color-ink);
  }

  .mono {
    white-space: nowrap;
  }
</style>
