<script lang="ts">
  /**
   * Kapitel-Hub „Grundlagen“: Lernziele und Einstiegshinweise aus
   * $lib/content/grundlagen/index.ts, die Liste der Unterkapitel aus der
   * Navigations-Registry (`getHubChildren`) — es gibt keine zweite Liste.
   */
  import ArticleLayout from '$lib/components/knowledge/ArticleLayout.svelte';
  import ArticleSection from '$lib/components/knowledge/ArticleSection.svelte';
  import ArticleBands from '$lib/components/knowledge/ArticleBands.svelte';
  import ArticleHeading from '$lib/components/knowledge/ArticleHeading.svelte';
  import type { TocItem } from '$lib/components/ui/TableOfContents.svelte';
  import type { ArticleBlock } from '$lib/content/types';
  import { getHubChildren } from '$lib/data/navigation';
  import { grundlagenHub, GRUNDLAGEN_TILES_ID } from '$lib/content/grundlagen/index';

  const chapters: ArticleBlock = {
    type: 'definitions',
    variant: 'term',
    items: getHubChildren(grundlagenHub.href).map((node) => ({
      term: `<a href="${node.href}">${node.label}</a>`,
      description: node.description ?? ''
    }))
  };

  const toc: TocItem[] = [
    { id: GRUNDLAGEN_TILES_ID, label: 'Die drei Kapitel', level: 2 },
    ...grundlagenHub.sections.map((section) => ({
      id: section.id,
      label: section.title,
      level: 2 as const
    }))
  ];
</script>

<ArticleLayout
  href={grundlagenHub.href}
  title={grundlagenHub.title}
  kicker={grundlagenHub.kicker}
  lead={grundlagenHub.lead}
  icon={grundlagenHub.icon}
  meta={grundlagenHub.meta}
  goals={grundlagenHub.goals}
  sources={grundlagenHub.sources}
  {toc}
>
  <section id={GRUNDLAGEN_TILES_ID} aria-labelledby="{GRUNDLAGEN_TILES_ID}-heading">
    <ArticleHeading
      title="Die drei Kapitel"
      level={2}
      id="{GRUNDLAGEN_TILES_ID}-heading"
      description="In dieser Reihenfolge bauen sie aufeinander auf."
    />
    <ArticleBands blocks={[chapters]} />
  </section>

  {#each grundlagenHub.sections as section (section.id)}
    <ArticleSection {section} level={2} />
  {/each}
</ArticleLayout>
