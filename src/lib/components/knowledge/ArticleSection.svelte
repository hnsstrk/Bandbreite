<script lang="ts">
  /**
   * Ein Abschnitt eines Wissen-Kapitels: Überschrift über alle Spalten,
   * darunter die Blöcke in Streifen des Rasters (`ArticleBands`).
   */
  import type { ArticleSection } from '$lib/content/types';
  import ArticleBands from './ArticleBands.svelte';
  import ArticleHeading from './ArticleHeading.svelte';
  import Self from './ArticleSection.svelte';

  interface Props {
    section: ArticleSection;
    level?: 2 | 3;
  }

  let { section, level = 2 }: Props = $props();
</script>

<section class="article-section article-section--l{level}" id={section.id} aria-labelledby="{section.id}-heading">
  <ArticleHeading title={section.title} {level} id="{section.id}-heading" description={section.description} />
  <ArticleBands blocks={section.blocks} {level} />

  {#if section.children?.length && level === 2}
    {#each section.children as child (child.id)}
      <Self section={child} level={3} />
    {/each}
  {/if}
</section>

<style>
  .article-section--l2 {
    margin-top: 2.5rem;
  }
</style>
