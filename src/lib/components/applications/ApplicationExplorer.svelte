<script lang="ts">
  /** Funkanwendungen: Diagramm und Liste mit gemeinsamer Auswahl, Suche und Filterung. */
  import { tick } from 'svelte';
  import SectionHeader from '$lib/components/ui/SectionHeader.svelte';
  import ApplicationControls from './ApplicationControls.svelte';
  import ApplicationFacts from './ApplicationFacts.svelte';
  import ApplicationFigure from './ApplicationFigure.svelte';
  import ApplicationList from './ApplicationList.svelte';
  import type { Entry } from './applicationModel';
  import type { ApplicationView } from './applicationView.svelte';

  interface Props {
    view: ApplicationView;
  }

  let { view }: Props = $props();

  let figure: HTMLElement;

  async function showInPlot(entry: Entry) {
    view.showEntry(entry);
    await tick();
    figure.scrollIntoView({ block: 'nearest' });
  }

  async function showInList({ id }: Entry) {
    view.revealInList();
    await tick();
    const row = document.getElementById(`anwendung-${id}`);
    row?.querySelector('button')?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'center' });
  }
</script>

<ApplicationControls {view} />

<div class="figure" bind:this={figure}>
  <ApplicationFigure {view} />
</div>

<div class="selection" aria-live="polite">
  {#if view.selected && view.origin === 'plot'}
    {@const entry = view.selected}
    <h2>{entry.name}</h2>
    <ApplicationFacts
      {entry}
      onshow={() => showInPlot(entry)}
      onlist={() => showInList(entry)}
      onclose={() => view.select(null)}
    />
  {:else}
    <p>
      {view.selected
        ? `Ausgewählt: ${view.selected.name}. Einzelheiten stehen in der Liste.`
        : 'Ein Klick auf einen Balken oder eine Zeile zeigt die Einzelheiten.'}
    </p>
  {/if}
</div>

<section>
  <SectionHeader title="Alle Anwendungen" id="liste" />
  <ApplicationList {view} onshow={showInPlot} />
</section>

<style>
  .figure {
    scroll-margin-top: 6rem;
  }

  .selection p {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  h2 {
    margin: 0 0 0.5rem;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
  }
</style>
