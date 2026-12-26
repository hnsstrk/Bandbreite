<script lang="ts">
  /**
   * Kanonischer Renderer eines Wissen-Kapitels im Zwölf-Spalten-Raster:
   *
   *   Kopf       PageHero
   *   7 | 5      Lernziele | Inhalt
   *   Abschnitte Text | Rand, Widgets über alle zwölf (`articleColumns.ts`)
   *   7 | 5      Quellen | Verwandte Themen
   *
   * Beim Lesen führt „Auf dieser Seite" im klebenden Kopf durch die Abschnitte.
   *
   * Zwei Betriebsarten:
   *
   * 1. **Content-Modell** — `article={…}` (`KnowledgeArticle`); Abschnitte,
   *    Inhaltsverzeichnis und Quellen entstehen aus den Daten.
   * 2. **Direktes Markup** — `title`, `lead`, `toc`, `goals`, `href` und ein
   *    Kind-Snippet. Dafür brauchen die Kapitel, die eigene Widgets zwischen
   *    die Abschnitte setzen, keine eigene Rastergeometrie; sie nehmen
   *    `ArticleHeading` und `ArticleBand`.
   */
  import type { Snippet } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import type { KnowledgeArticle } from '$lib/content/types';
  import { parseWidgetParam, widgetAnchorId, widgetDetour } from '$lib/data/widgets';
  import type { TocItem } from '$lib/components/ui/TableOfContents.svelte';
  import type { IconName } from '$lib/components/ui/icons';
  import PageHero from '$lib/components/ui/PageHero.svelte';
  import LearningGoals from '$lib/components/ui/LearningGoals.svelte';
  import TableOfContents from '$lib/components/ui/TableOfContents.svelte';
  import RelatedTopics from '$lib/components/ui/RelatedTopics.svelte';
  import ArticleBand from './ArticleBand.svelte';
  import ArticleHeading from './ArticleHeading.svelte';
  import ArticleSection from './ArticleSection.svelte';
  import ArticlePagination from './ArticlePagination.svelte';

  interface Props {
    /** Kapitel als Datenmodell; schließt `children` aus. */
    article?: KnowledgeArticle;
    /** Abschnitte als Markup, wenn kein `article` übergeben wird. */
    children?: Snippet;
    /** Pfad der Seite mit Schrägstrich am Ende (Kapitelnavigation, Verweise). */
    href?: string;
    title?: string;
    kicker?: string;
    lead?: string;
    icon?: IconName;
    /** Meta-Zeile im Seitenkopf, z. B. „Grundlage" oder „Lesezeit". */
    meta?: { label: string; value: string }[];
    goals?: string[];
    /** Inhaltsverzeichnis im Markup-Betrieb (im Datenbetrieb abgeleitet). */
    toc?: TocItem[];
    sources?: string[];
    /** Vorheriges/nächstes Kapitel am Fuß anzeigen. */
    pagination?: boolean;
  }

  let {
    article,
    children,
    href,
    title,
    kicker,
    lead,
    icon,
    meta,
    goals,
    toc,
    sources,
    pagination = true
  }: Props = $props();

  const heroTitle = $derived(article?.title ?? title ?? '');
  const heroKicker = $derived(article?.kicker ?? kicker ?? 'Wissen');
  const heroLead = $derived(article?.lead ?? lead);
  const heroIcon = $derived(article?.icon ?? icon);
  const heroMeta = $derived(article?.meta ?? meta ?? []);
  const articleGoals = $derived(article?.goals ?? goals ?? []);
  const articleSources = $derived(article?.sources ?? sources ?? []);
  const pageHref = $derived(article?.href ?? href ?? '');

  let articleEl = $state<HTMLElement | null>(null);

  /**
   * Deep-Link `?w=<widgetId>`: nach dem Einhängen zum Widget scrollen und den
   * Fokus hineinsetzen. Der Effekt läuft nur im Browser — beim Prerendern
   * gibt es keine Suchparameter. Das kurze Aufleuchten des Rahmens besorgt
   * der Baustein selbst (`ArticleBlock`).
   *
   * Ist das Widget inzwischen in ein anderes Kapitel umgezogen, führt der alte
   * Link dorthin weiter; `replaceState` hält „Zurück" im Browser brauchbar.
   */
  $effect(() => {
    const id = parseWidgetParam(page.url.searchParams);
    const root = articleEl;
    if (!id || !root) return;

    const target = root.querySelector<HTMLElement>(`#${CSS.escape(widgetAnchorId(id))}`);
    if (!target) {
      const detour = widgetDetour(page.url);
      if (detour) void goto(detour, { replaceState: true });
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  });

  const tocItems = $derived<TocItem[]>(
    article
      ? article.sections.flatMap((section) => [
          { id: section.id, label: section.title, level: 2 as const },
          ...(section.children ?? []).map((child) => ({
            id: child.id,
            label: child.title,
            level: 3 as const
          }))
        ])
      : (toc ?? [])
  );
</script>

{#snippet contents()}
  <TableOfContents items={tocItems} />
{/snippet}

{#snippet related()}
  <RelatedTopics href={pageHref} />
{/snippet}

<article class="article" bind:this={articleEl}>
  <PageHero kicker={heroKicker} title={heroTitle} lead={heroLead} icon={heroIcon} meta={heroMeta} />

  {#if articleGoals.length > 0}
    <ArticleBand side={contents}>
      <LearningGoals goals={articleGoals} />
    </ArticleBand>
  {:else if tocItems.length > 0}
    <ArticleBand>{@render contents()}</ArticleBand>
  {/if}

  {#if article}
    {#each article.sections as section (section.id)}
      <ArticleSection {section} level={2} />
    {/each}
  {:else if children}
    <div class="article__flow">{@render children()}</div>
  {/if}

  {#if pageHref && pagination}
    <ArticlePagination href={pageHref} />
  {/if}

  {#if articleSources.length > 0}
    <section class="article__end" aria-labelledby="quellen-heading">
      <ArticleBand side={pageHref ? related : undefined}>
        <ArticleHeading title="Quellen" id="quellen-heading" />
        <ul class="article__sources">
          {#each articleSources as source (source)}
            <li>{@html source}</li>
          {/each}
        </ul>
      </ArticleBand>
    </section>
  {:else if pageHref}
    {@render related()}
  {/if}
</article>

<style>
  .article {
    container: article / inline-size;
    font-size: var(--font-size-base);
  }

  /* Markup-Betrieb: Abschnitte mit eigenem Inhalt, etwa Tabellen und Rechner. */
  .article__flow > :global(section:not(.article-section)) {
    margin-top: 2.5rem;
  }

  .article__flow > :global(section > :where(:not(:first-child))) {
    margin-top: 0.75rem;
  }

  .article__flow > :global(.ui-callout) {
    margin-block: 1.5rem 0;
  }

  .article__end {
    margin-top: 1.5rem;
  }

  .article__end :global(.related) {
    margin-top: 0;
  }

  .article__sources {
    list-style: none;
    margin: 0;
    padding: 0;
    font-size: var(--font-size-sm);
  }

  .article__sources li {
    margin: 0;
    padding: 0.375rem 0;
    border-bottom: 1px solid var(--color-line-subtle);
    line-height: 1.25rem;
  }

  @container article (min-width: 900px) {
    .article__flow > :global(.ui-callout),
    .article__flow > :global(section > .ui-callout) {
      width: calc((100% - 1.5rem) * 7 / 12);
    }
  }
</style>
