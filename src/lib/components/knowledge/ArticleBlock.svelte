<script lang="ts">
  /**
   * Rendert einen einzelnen Inhaltsblock eines Wissen-Kapitels.
   * Wo er steht — Text, Rand oder volle Breite —, entscheidet
   * `articleColumns.ts`; die Formelzeichen einer Formel stehen dort im Rand.
   */
  import { untrack } from 'svelte';
  import { page } from '$app/state';
  import type { ArticleBlock } from '$lib/content/types';
  import FormulaBlock from '$lib/components/ui/FormulaBlock.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import ArticleTable from './ArticleTable.svelte';
  import ArticleCards from './ArticleCards.svelte';
  import { WIDGETS } from './widgetRegistry';
  import { subscriptHtml } from '$lib/utils/subscript';
  import { parseWidgetParam, widgetAnchorId } from '$lib/data/widgets';
  import { setWidgetId } from './widgetContext';

  interface Props {
    block: ArticleBlock;
    /** Überschriftenebene des umgebenden Abschnitts */
    level: 2 | 3;
  }

  let { block, level }: Props = $props();
  const childLevel = $derived((level + 1) as 3 | 4);

  // Der Rahmen im Inneren (`WidgetFrame`) kennt seine Kennung sonst nicht;
  // darüber blendet er den Knopf „Link zum Widget kopieren“ ein. Der Blocktyp
  // eines Bausteins wechselt nicht — der Kontext wird einmal gesetzt.
  untrack(() => {
    if (block.type === 'widget') setWidgetId(block.id);
  });

  /** Wie lange der Rahmen nach einem Sprung über `?w=` aufleuchtet (ms). */
  const HIGHLIGHT_MS = 2500;

  let linked = $state(false);

  // Deep-Link `?w=<id>`: dieses Widget kurz hervorheben. Gescrollt und
  // fokussiert wird in `ArticleLayout`, das den Artikel als Ganzes kennt.
  $effect(() => {
    if (block.type !== 'widget') return;
    if (parseWidgetParam(page.url.searchParams) !== block.id) return;
    linked = true;
    const timer = setTimeout(() => (linked = false), HIGHLIGHT_MS);
    return () => {
      clearTimeout(timer);
      linked = false;
    };
  });
</script>

{#if block.type === 'paragraph'}
  <p>{@html subscriptHtml(block.html)}</p>
{:else if block.type === 'list'}
  {#if block.ordered}
    <ol>
      {#each block.items as item, i (i)}<li>{@html subscriptHtml(item)}</li>{/each}
    </ol>
  {:else}
    <ul>
      {#each block.items as item, i (i)}<li>{@html subscriptHtml(item)}</li>{/each}
    </ul>
  {/if}
{:else if block.type === 'formula'}
  <FormulaBlock
    formula={block.formula}
    alt={block.alt}
    label={block.label}
    number={block.number}
    class="article-formula"
  />
{:else if block.type === 'callout'}
  <Callout tone={block.tone} title={block.title} source={block.source}>
    {@html subscriptHtml(block.html)}
  </Callout>
{:else if block.type === 'table'}
  <ArticleTable {block} />
{:else if block.type === 'definitions'}
  <dl class="definitions definitions--{block.variant ?? 'symbol'}">
    {#each block.items as item (item.term)}
      <div class="definition">
        <dt>{@html subscriptHtml(item.term)}</dt>
        <dd>{@html subscriptHtml(item.description)}</dd>
      </div>
    {/each}
  </dl>
{:else if block.type === 'cards'}
  <ArticleCards {block} level={childLevel} />
{:else if block.type === 'widget'}
  {@const Widget = WIDGETS[block.id]}
  <!-- Sprungziel des Deep-Links `?w=<id>`; `ArticleLayout` scrollt hierher,
	     setzt den Fokus und hebt den Rahmen kurz hervor. -->
  <div
    class="article-wide"
    class:article-wide--linked={linked}
    id={widgetAnchorId(block.id)}
    data-widget={block.id}
    tabindex="-1"
  >
    <Widget />
  </div>
{:else if block.type === 'question'}
  <details class="question">
    <summary class="question__summary">Verständnisfrage: {@html subscriptHtml(block.question)}</summary>
    <p class="question__answer">{@html subscriptHtml(block.answer)}</p>
  </details>
{/if}

<style>
  /* Formel als Zeile im Text: Formel, Bezeichnung, Nummer am rechten Rand. */
  :global(.ui-formula.article-formula) {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.125rem 1.25rem;
    margin-bottom: 0;
    padding: 0.5625rem 0;
    border: 0;
    border-block: 1px solid var(--color-line-subtle);
    border-radius: 0;
  }

  /* Formel nach Formel oder Begriffsliste: deren Unterlinie genügt. */
  :global(.ui-formula.article-formula + .ui-formula.article-formula),
  .definitions + :global(.ui-formula.article-formula) {
    margin-top: 0;
    border-top: 0;
  }

  :global(.article-formula .ui-formula__body) {
    display: contents;
  }

  :global(.article-formula .ui-formula__math) {
    flex: 0 1 auto;
    max-width: 100%;
  }

  :global(.article-formula .ui-formula__text) {
    font-size: 1.0625rem;
    line-height: 1.5rem;
  }

  :global(.article-formula .ui-formula__caption) {
    margin: 0;
    font-size: 0.8125rem;
    color: var(--color-ink-muted);
  }

  :global(.article-formula .ui-formula__number) {
    order: 1;
    margin-left: auto;
    font-size: 0.8125rem;
    color: var(--color-ink-subtle);
  }

  /* Schmal: Nummer neben der Formel, Bezeichnung darunter. */
  @container article (max-width: 599px) {
    :global(.article-formula .ui-formula__caption) {
      order: 2;
      flex-basis: 100%;
    }
  }

  .definitions {
    border-bottom: 1px solid var(--color-line-subtle);
  }

  .definition {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.25rem 1.25rem;
    padding: 0.5rem 0;
    border-top: 1px solid var(--color-line-subtle);
  }

  .definition dt {
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .definition dd {
    margin: 0;
    color: var(--color-ink);
  }

  @container article (min-width: 600px) {
    .definition {
      grid-template-columns: 11.875rem minmax(0, 1fr);
    }

    /* Kurze Formelzeichen brauchen weniger Platz als Fachbegriffe. */
    .definitions--symbol .definition {
      grid-template-columns: 7rem minmax(0, 1fr);
    }
  }

  .question {
    padding: 0.125rem 0 0.125rem 0.875rem;
    border-left: 2px solid var(--color-line-strong);
  }

  .question__summary {
    cursor: pointer;
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .question__answer {
    margin: 0.5rem 0 0;
  }

  .article-wide {
    margin-top: 1rem;
  }

  /* Kurzes Aufleuchten nach einem Sprung über `?w=<id>`; der Tastaturfokus
     bekommt denselben Ring. */
  .article-wide--linked,
  .article-wide:focus-visible {
    outline: 2px solid var(--color-focus-ring);
    outline-offset: 4px;
  }
</style>
