<script lang="ts" module>
  export interface FormulaLine {
    /** Formel mit Zeichen, Indizes mit Unterstrich („P_RX") */
    text: string;
    /** Dieselbe Formel mit den eingestellten Zahlen */
    numbers?: string;
  }

  export interface Quantity {
    symbol: string;
    meaning: string;
    value: string;
  }
</script>

<script lang="ts">
  /** Unterer Teil eines Rechners: Formel mit Größen, daneben Verweise aus `relations.ts`. */
  import MathText from '$lib/components/ui/MathText.svelte';
  import { getRelatedTopics } from '$lib/data/relations';
  import { spokenSubscripts } from '$lib/utils/subscript';

  interface Props {
    href: string;
    about: string;
    formulas: FormulaLine[];
    quantities: Quantity[];
    source?: string;
  }

  let { href, about, formulas, quantities, source }: Props = $props();

  const uid = $props.id();
  const topics = $derived(getRelatedTopics(href));
  const links = $derived([
    { title: 'Verstehen', topics: topics.filter(({ node }) => node.href.startsWith('/wissen/')) },
    { title: 'Weiterrechnen', topics: topics.filter(({ node }) => !node.href.startsWith('/wissen/')) }
  ]);
</script>

<div class="calc__below">
  <section aria-labelledby="{uid}-formula">
    <h2 id="{uid}-formula">Formel</h2>
    <p class="calc__about">{about}</p>
    {#each formulas as formula (formula.text)}
      <p class="calc__formula">
        <span class="sr-only">{spokenSubscripts(formula.text)}</span>
        <span aria-hidden="true"><MathText text={formula.text} /></span>
        {#if formula.numbers}<span class="calc__numbers"><MathText text={formula.numbers} /></span>{/if}
      </p>
    {/each}
    <table>
      <caption class="sr-only">Größen der Formel</caption>
      <thead class="sr-only">
        <tr><th scope="col">Zeichen</th><th scope="col">Größe</th><th scope="col">Wert</th></tr>
      </thead>
      <tbody>
        {#each quantities as quantity (quantity.symbol)}
          <tr>
            <th scope="row"><MathText text={quantity.symbol} /></th>
            <td>{quantity.meaning}</td>
            <td>{quantity.value}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    {#if source}<p class="calc__source">Quelle: {source}</p>{/if}
  </section>

  <div class="calc__links">
    {#each links as group (group.title)}
      {#if group.topics.length > 0}
        <nav aria-labelledby="{uid}-{group.title}">
          <h2 id="{uid}-{group.title}">{group.title}</h2>
          <ul>
            {#each group.topics as { node, reason } (node.href)}
              <li><a href={node.href}>{node.label}</a><span>{reason}</span></li>
            {/each}
          </ul>
        </nav>
      {/if}
    {/each}
  </div>
</div>

<style>
  p {
    margin: 0;
  }

  .calc__below {
    display: grid;
    grid-template-columns: 7fr 5fr;
    gap: 2.5rem;
    margin-top: 2.5rem;
  }

  h2 {
    margin: 0 0 0.75rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--color-line-head);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-heading);
    line-height: 1.625rem;
  }

  .calc__about {
    margin-bottom: 1rem;
    line-height: 1.5rem;
    color: var(--color-ink);
  }

  .calc__formula {
    margin-bottom: 0.75rem;
    padding-left: 0.75rem;
    border-left: 2px solid var(--color-line-strong);
    font-size: var(--font-size-lg);
    line-height: 1.625rem;
    color: var(--color-ink);
  }

  .calc__numbers {
    display: block;
    font-size: var(--font-size-base);
    font-variant-numeric: tabular-nums;
    color: var(--color-ink-muted);
  }

  table {
    width: 100%;
    margin-top: 1rem;
    border-collapse: collapse;
    font-size: var(--font-size-base);
  }

  tbody :is(th, td) {
    padding: 0.375rem 0.75rem 0.375rem 0;
    border-bottom: 1px solid var(--color-line-subtle);
    font-weight: 400;
    text-align: left;
    vertical-align: top;
    color: var(--color-ink);
  }

  tbody td:last-child {
    padding-right: 0;
    font-variant-numeric: tabular-nums;
    text-align: right;
    white-space: nowrap;
  }

  .calc__source {
    margin-top: 0.5rem;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .calc__links {
    display: grid;
    gap: 1.5rem;
    align-content: start;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    padding: 0.375rem 0;
    border-bottom: 1px solid var(--color-line-subtle);
  }

  li a {
    color: var(--color-brand);
  }

  li span {
    display: block;
    font-size: var(--font-size-sm);
    line-height: 1.125rem;
    color: var(--color-ink-muted);
  }

  @media (max-width: 1023px) {
    .calc__below {
      grid-template-columns: minmax(0, 1fr);
      gap: 1.5rem;
    }
  }

  @media (max-width: 799px) {
    h2 {
      scroll-margin-top: 10rem;
    }

    li a {
      display: inline-block;
      padding-block: 0.5rem;
    }
  }
</style>
