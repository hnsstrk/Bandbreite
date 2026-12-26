<script lang="ts">
  /**
   * Gemeinsamer Rahmen der interaktiven Wissen-Widgets:
   * Titel, Abspielen und Link kopieren, Ablesung, Bühne in voller Breite, Regler
   * daneben oder darunter, Erklärkasten, Fußnote und aufklappbare Wertetabelle.
   */
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import Stage from '$lib/components/plot/Stage.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import { WIDGET_PARAM } from '$lib/data/widgets';
  import { copyToClipboard } from '$lib/utils/urlState.svelte';
  import { getWidgetId } from './widgetContext';

  interface Props {
    title: string;
    /** Beschreibung der Grafik (wird `aria-label` der Bühne) */
    description: string;
    level?: 3 | 4;
    /** Play/Pause anzeigen */
    playable?: boolean;
    playing?: boolean;
    /** Hinweis, wenn die Systemeinstellung Bewegung reduziert */
    reducedMotion?: boolean;
    ontoggle?: () => void;
    /** Regler */
    controls?: Snippet;
    /** Ablesung über der Bühne: `ResultCard`s, die wichtigste zuerst */
    results?: Snippet;
    /** Erklärkasten (`Callout`) unter Bühne und Reglern, vor der Fußnote */
    note?: Snippet;
    /** Wertetabelle (`<table>`), aufklappbar unter der Bühne */
    dataTable?: Snippet;
    footnote?: string;
    /** Regler immer unter der Bühne, auch wenn daneben Platz wäre */
    stacked?: boolean;
    /** Die Bühne ist selbst bedienbar (`Cursor`, wählbare `Marks`, Schaltflächen) */
    interactive?: boolean;
    /** Bühne; bekommt ihre gemessene Breite in px (0, solange nicht gemessen) */
    children: Snippet<[width: number]>;
    class?: string;
  }

  let {
    title,
    description,
    level = 3,
    playable = false,
    playing = true,
    reducedMotion = false,
    ontoggle,
    controls,
    results,
    note,
    dataTable,
    footnote,
    stacked = false,
    interactive = false,
    children,
    class: klass = ''
  }: Props = $props();

  const headingId = $props.id();

  /** Kennung aus dem umgebenden Kapitelblock; außerhalb eines Kapitels leer. */
  const widgetId = getWidgetId();

  /** Wie lange die Rückmeldung „Link kopiert" stehen bleibt (ms). */
  const FEEDBACK_MS = 2000;

  let copyState = $state<'idle' | 'copied' | 'failed'>('idle');
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  async function handleCopyClick() {
    if (!widgetId) return;
    const target = new URL(page.url.href);
    target.hash = '';
    target.searchParams.set(WIDGET_PARAM, widgetId);
    const ok = await copyToClipboard(target.toString());
    copyState = ok ? 'copied' : 'failed';
    if (copyTimer) clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copyState = 'idle'), FEEDBACK_MS);
  }
</script>

<section class="widget {klass}" aria-labelledby={headingId}>
  <header class="widget__head">
    <svelte:element this={`h${level}`} id={headingId} class="widget__title">{title}</svelte:element>
    <div class="widget__actions">
      {#if playable}
        <Button
          size="sm"
          variant="ghost"
          icon={playing ? 'pause' : 'play'}
          onclick={ontoggle}
          title={reducedMotion ? 'Bewegung ist im System reduziert; der Knopf startet sie trotzdem' : undefined}
        >
          {playing ? 'Pause' : 'Abspielen'}
        </Button>
      {/if}
      {#if widgetId}
        <Button
          size="sm"
          variant="ghost"
          icon="share"
          iconOnly
          label="Link zum Widget kopieren"
          title="Link zum Widget kopieren"
          onclick={handleCopyClick}
        />
      {/if}
    </div>
  </header>

  {#if widgetId}
    <p class="sr-only" role="status" aria-live="polite">
      {#if copyState === 'copied'}Link kopiert{:else if copyState === 'failed'}Kopieren nicht möglich{/if}
    </p>
  {/if}

  <Stage {description} {interactive} {stacked} readout={results} {controls} {note} {dataTable} {footnote} {children} />
</section>

<style>
  .widget {
    margin-top: 2rem;
    padding-top: 0.625rem;
    border-top: 1px solid var(--color-line-head);
    scroll-margin-top: 6rem;
  }

  .widget__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.25rem;
  }

  .widget__actions {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    flex-shrink: 0;
  }

  .widget__title {
    margin: 0;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    line-height: 1.375rem;
    color: var(--color-ink);
  }
</style>
