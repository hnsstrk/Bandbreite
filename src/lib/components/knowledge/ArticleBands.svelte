<script lang="ts">
  /**
   * Blöcke eines Abschnitts, angeordnet nach `articleColumns.ts`. Kapitel im
   * Markup-Betrieb rufen die Komponente zwischen ihren Widgets direkt auf.
   */
  import type { ArticleBlock as Block } from '$lib/content/types';
  import ArticleBand from './ArticleBand.svelte';
  import ArticleBlock from './ArticleBlock.svelte';
  import FormulaSizes from './FormulaSizes.svelte';
  import { layoutBlocks, type SideItem } from './articleColumns';

  interface Props {
    blocks: Block[];
    /** Überschriftenebene des umgebenden Abschnitts */
    level?: 2 | 3;
  }

  let { blocks, level = 2 }: Props = $props();

  const bands = $derived(layoutBlocks(blocks));
</script>

{#snippet sideItems(items: SideItem[])}
  {#each items as item, i (i)}
    {#if item.type === 'sizes'}
      <FormulaSizes variables={item.variables} />
    {:else}
      <ArticleBlock block={item} {level} />
    {/if}
  {/each}
{/snippet}

{#each bands as band (band.key)}
  {#if band.kind === 'full'}
    <div class="full"><ArticleBlock block={band.block} {level} /></div>
  {:else}
    {#snippet side()}{@render sideItems(band.side)}{/snippet}
    <ArticleBand side={band.side.length > 0 ? side : undefined}>
      {#each band.text as block, i (i)}<ArticleBlock {block} {level} />{/each}
    </ArticleBand>
  {/if}
{/each}

<style>
  .full {
    margin-top: 1rem;
  }
</style>
