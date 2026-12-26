<script lang="ts">
  /**
   * Gemeinsamer Aufbau von `ChartFrame` und `WidgetFrame`; nicht direkt verwenden.
   *
   * Ablesung oben, darunter die Zeichenfläche in voller Breite. Die Regler stehen
   * ab 1184 px Eigenbreite in einer Spalte von 288 px daneben, sonst darunter.
   * Erklärkasten, Fußnote und aufklappbare Wertetabelle schließen ab.
   */
  import { onMount, type Snippet } from 'svelte';
  import MathText from '$lib/components/ui/MathText.svelte';

  interface Props {
    /** Was die Grafik zeigt; Textalternative */
    description: string;
    /** Gemessene Breite der Zeichenfläche in px */
    width?: number;
    /** Mindestbreite alter Diagramme mit `viewBox`; darunter wird gescrollt */
    minWidth?: number;
    /** Die Grafik ist selbst bedienbar: Gruppe statt Bild */
    interactive?: boolean;
    /** Regler immer unter die Grafik */
    stacked?: boolean;
    readout?: Snippet;
    controls?: Snippet;
    /** Erklärkasten (`Callout`) unter Bühne und Reglern, vor der Fußnote */
    note?: Snippet;
    dataTable?: Snippet;
    footnote?: string;
    children: Snippet<[width: number]>;
  }

  let {
    description,
    width = $bindable(0),
    minWidth = 0,
    interactive = false,
    stacked = false,
    readout,
    controls,
    note,
    dataTable,
    footnote,
    children
  }: Props = $props();

  let figure: HTMLDivElement;

  onMount(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      width = Math.floor(entry.contentRect.width);
    });
    observer.observe(figure);
    return () => observer.disconnect();
  });
</script>

<div class="stage">
  {#if readout}<div class="stage__readout">{@render readout()}</div>{/if}
  <div class="stage__grid" class:stage__grid--side={controls && !stacked}>
    <div class="stage__figure" bind:this={figure}>
      <div
        class="stage__canvas"
        style:--canvas-min="{minWidth}px"
        role={interactive ? 'group' : 'img'}
        aria-label={description}
      >
        {@render children(width)}
      </div>
    </div>
    {#if controls}<div class="stage__controls">{@render controls()}</div>{/if}
  </div>
  {#if note}<div class="stage__note">{@render note()}</div>{/if}
  {#if footnote}<p class="stage__footnote"><MathText text={footnote} /></p>{/if}
  {#if dataTable}
    <details class="stage__table">
      <summary>Wertetabelle</summary>
      <div class="stage__table-scroll">{@render dataTable()}</div>
    </details>
  {/if}
</div>

<style>
  .stage {
    container-type: inline-size;
    min-width: 0;
  }

  .stage__readout {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 0.25rem 1.5rem;
    padding: 0.375rem 0 0.75rem;
  }

  .stage__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem 1.5rem;
    align-items: start;
  }

  .stage__figure {
    min-width: 0;
    overflow-x: auto;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-control);
    background-color: var(--color-surface);
  }

  .stage__figure:has(:global(.ui-plot)) {
    padding: 0.625rem 0.75rem;
  }

  .stage__canvas {
    min-width: var(--canvas-min);
  }

  .stage__canvas:has(:global(.ui-plot)) {
    min-width: 0;
  }

  /* Noch nicht umgebaute Diagramme: skalieren mit ihrer viewBox. */
  .stage__canvas :global(svg[viewBox]:not(.ui-icon)) {
    display: block;
    width: 100%;
    height: auto;
  }

  .stage__controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(13.75rem, 100%), 1fr));
    gap: 1.125rem 1.5rem;
    align-items: start;
    min-width: 0;
  }

  @container (min-width: 1184px) {
    .stage__grid--side {
      grid-template-columns: minmax(0, 1fr) 18rem;
    }

    .stage__grid--side .stage__controls {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  /* Abstand am Inhalt: Ein gerade leerer Platz nimmt keine Höhe ein. */
  .stage__note > :global(*) {
    margin-block: 0.75rem 0;
  }

  .stage__footnote {
    margin: 0.5rem 0 0;
    font-size: var(--font-size-sm);
    line-height: 1.125rem;
    color: var(--color-ink-muted);
  }

  .stage__table {
    margin-top: 0.375rem;
    font-size: var(--font-size-sm);
  }

  .stage__table summary {
    width: fit-content;
    padding-block: 0.25rem;
    color: var(--color-brand);
    cursor: pointer;
  }

  .stage__table-scroll {
    max-width: 47.5rem;
    margin-top: 0.25rem;
    overflow-x: auto;
  }

  .stage__table-scroll :global(table) {
    width: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }

  .stage__table-scroll :global(caption) {
    padding-bottom: 0.375rem;
    text-align: left;
    color: var(--color-ink-muted);
  }

  .stage__table-scroll :global(:is(th, td)) {
    padding: 0.3125rem 0.75rem 0.3125rem 0;
    border-bottom: 1px solid var(--color-line-subtle);
    text-align: left;
    vertical-align: top;
  }

  .stage__table-scroll :global(thead th) {
    border-bottom-color: var(--color-line-head);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink-subtle);
    vertical-align: bottom;
  }

  @media (max-width: 767px) {
    .stage__figure:has(:global(.ui-plot)) {
      padding: 0.5rem;
    }

    .stage__table summary {
      padding-block: 0.75rem;
    }
  }
</style>
