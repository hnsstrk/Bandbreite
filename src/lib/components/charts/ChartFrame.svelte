<script lang="ts">
  /**
   * Gemeinsamer Rahmen für Diagramme: Titel, Aktionen, Ablesung, Zeichenfläche,
   * Regler, Fußnote und aufklappbare Wertetabelle.
   *
   * Neue Diagramme setzen einen `Plot` hinein (siehe `plot/README.md`); er misst
   * seine Breite selbst. `width`, `minWidth` und `legend` brauchen nur noch
   * Diagramme mit `viewBox`.
   */
  import type { Snippet } from 'svelte';
  import Stage from '$lib/components/plot/Stage.svelte';

  interface Props {
    /** Sichtbarer Titel über dem Diagramm */
    title?: string;
    /** Überschriftenebene des Titels */
    level?: 2 | 3 | 4;
    /** Beschreibung, was das Diagramm zeigt (Pflicht für Screenreader) */
    description: string;
    /** Das Diagramm ist selbst bedienbar (`Cursor`, `Overview`, wählbare `Marks`) */
    interactive?: boolean;
    /** Regler immer unter das Diagramm */
    stacked?: boolean;
    /** Gemessene Breite der Zeichenfläche in Pixeln */
    width?: number;
    /** Mindestbreite von Diagrammen mit `viewBox`; darunter wird gescrollt */
    minWidth?: number;
    /** Legende unter dem Titel */
    legend?: Snippet;
    /** Ablesung über dem Diagramm: `ResultCard`s */
    readout?: Snippet;
    /** Regler neben oder unter dem Diagramm */
    controls?: Snippet;
    /** Wertetabelle (`<table>`), aufklappbar unter dem Diagramm */
    dataTable?: Snippet;
    /** Fußnote, z. B. Quellenangabe */
    footnote?: string;
    /** Aktionen rechts im Kopf, z. B. Export */
    actions?: Snippet;
    /** Diagramm; bekommt die gemessene Breite */
    children: Snippet<[width: number]>;
    class?: string;
  }

  let {
    title,
    level = 3,
    description,
    interactive = false,
    stacked = false,
    width = $bindable(0),
    minWidth = 500,
    legend,
    readout,
    controls,
    dataTable,
    footnote,
    actions,
    children,
    class: klass = ''
  }: Props = $props();

  const headingId = $props.id();
</script>

<figure class="ui-chart {klass}" aria-labelledby={title ? headingId : undefined}>
  {#if title || actions}
    <div class="ui-chart__head">
      {#if title}
        <svelte:element this={`h${level}`} id={headingId} class="ui-chart__title">
          {title}
        </svelte:element>
      {/if}
      {#if actions}
        <div class="ui-chart__actions">{@render actions()}</div>
      {/if}
    </div>
  {/if}

  {#if legend}
    <div class="ui-chart__legend">{@render legend()}</div>
  {/if}

  <Stage
    {description}
    {interactive}
    {stacked}
    bind:width
    {minWidth}
    {readout}
    {controls}
    {dataTable}
    {footnote}
    {children}
  />
</figure>

<style>
  .ui-chart {
    margin: 0;
    min-width: 0;
  }

  .ui-chart__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.25rem 1rem;
    margin-bottom: 0.375rem;
  }

  .ui-chart__title {
    margin: 0;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    line-height: 1.375rem;
    color: var(--color-ink);
  }

  .ui-chart__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
  }

  .ui-chart__legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1rem;
    margin-bottom: 0.375rem;
    font-size: var(--font-size-xs);
    color: var(--color-ink-muted);
  }
</style>
