<script lang="ts">
  /**
   * Gerüst aller Rechnerseiten: Titel und Vorgaben, Ergebnisleiste, Eingaben
   * neben dem Diagramm, darunter Formel und Verweise.
   *
   * Titel und Verweise kommen aus `navigation.ts` und `relations.ts`.
   */
  import type { Snippet } from 'svelte';
  import { findNode } from '$lib/data/navigation';
  import CalculatorActions from './CalculatorActions.svelte';
  import CalculatorFormula, { type FormulaLine, type Quantity } from './CalculatorFormula.svelte';
  import CalculatorResult, { type Reading, type Verdict } from './CalculatorResult.svelte';

  interface Props {
    /** Pfad der Seite mit Schrägstrich am Ende */
    href: string;
    /** Zustand für „Link kopieren" und „Zurücksetzen" */
    state: { shareLink: string; canReset: boolean; reset: () => void };
    presets?: Snippet;
    /** Der eine Wert, um den es geht */
    result: Reading;
    verdict?: Verdict;
    /** Wenige weitere Werte */
    readings?: Reading[];
    /** Einschränkung der Rechnung, solange sie zutrifft */
    notice?: string;
    inputs: Snippet;
    chart: Snippet;
    /** Ein bis drei Sätze zur Bedeutung */
    about: string;
    formulas: FormulaLine[];
    quantities: Quantity[];
    source?: string;
    /** Weitere Abschnitte des Rechners zwischen Diagramm und Formel */
    children?: Snippet;
  }

  let {
    href,
    state,
    presets,
    result,
    verdict,
    readings = [],
    notice,
    inputs,
    chart,
    about,
    formulas,
    quantities,
    source,
    children
  }: Props = $props();
</script>

<div class="calc">
  <header class="calc__head">
    <h1>{findNode(href)?.label}</h1>
    <CalculatorActions shareLink={state.shareLink} canReset={state.canReset} onreset={() => state.reset()} />
  </header>

  {#if presets}<div class="calc__presets">{@render presets()}</div>{/if}

  <CalculatorResult {result} {verdict} {readings} />

  {#if notice}<p class="calc__notice" role="status">{notice}</p>{/if}

  <div class="calc__work">
    <form class="calc__inputs" aria-label="Eingaben" onsubmit={(event) => event.preventDefault()}>
      {@render inputs()}
    </form>
    <div class="calc__chart">{@render chart()}</div>
  </div>

  {@render children?.()}

  <CalculatorFormula {href} {about} {formulas} {quantities} {source} />
</div>

<style>
  .calc__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.25rem 1.5rem;
    margin-bottom: 0.5rem;
  }

  h1 {
    margin: 0;
    font-size: var(--font-size-3xl);
    font-weight: var(--font-weight-heading);
    line-height: 2.25rem;
  }

  .calc__presets {
    margin-bottom: 0.75rem;
  }

  .calc__notice {
    margin: 0 0 1rem;
    padding-left: 0.75rem;
    border-left: 2px solid var(--color-ink);
    font-size: var(--font-size-base);
    line-height: 1.375rem;
    color: var(--color-ink);
  }

  .calc__work {
    display: grid;
    grid-template-columns: 21.25rem minmax(0, 1fr);
    gap: 1rem;
    align-items: start;
  }

  .calc__chart {
    min-width: 0;
  }

  @media (max-width: 1023px) {
    .calc__work {
      grid-template-columns: 18.75rem minmax(0, 1fr);
    }
  }

  @media (max-width: 799px) {
    .calc__work {
      grid-template-columns: minmax(0, 1fr);
    }

    /* Beim Anspringen eines Feldes bleibt es unter der klebenden Leiste sichtbar. */
    .calc :global(:is(input, select)) {
      scroll-margin-top: 10rem;
    }
  }
</style>
