<script lang="ts">
  /** Formelgrößen in der Randspalte: Zeichen, Bedeutung, Einheit. */
  import MathText from '$lib/components/ui/MathText.svelte';
  import type { FormulaVariable } from '$lib/content/types';

  interface Props {
    variables: FormulaVariable[];
  }

  let { variables }: Props = $props();
</script>

<dl class="sizes" aria-label="Formelgrößen">
  {#each variables as variable, index (index)}
    <div>
      <dt><MathText text={variable.symbol} /></dt>
      <dd><MathText text={variable.meaning} /></dd>
      <dd class="sizes__unit">{variable.unit ?? ''}</dd>
    </div>
  {/each}
</dl>

<style>
  .sizes {
    margin: 0;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
  }

  .sizes > div {
    display: grid;
    grid-template-columns: minmax(2.75rem, auto) minmax(0, 1fr) auto;
    gap: 0.75rem;
    padding: 0.375rem 0;
    border-bottom: 1px solid var(--color-line-subtle);
  }

  .sizes > div:first-child {
    border-top: 1px solid var(--color-line-head);
  }

  dt {
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  dd {
    margin: 0;
    color: var(--color-ink-muted);
  }

  .sizes__unit {
    color: var(--color-ink-subtle);
  }
</style>
