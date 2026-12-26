<script lang="ts">
  /**
   * Kopf in zwei flachen Zeilen.
   *
   * Zeile 1 nennt die vier Bereiche als echte Links, dazu Suche, „Alle Seiten"
   * und Farbschema. Zeile 2 (`SectionRow`) zeigt die Geschwister der aktuellen
   * Seite; ein aktiver Lernpfad übernimmt sie (`PathRow`). Nichts klappt beim
   * Überfahren auf, es gibt nur Links und Schalter mit `aria-expanded`.
   */
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import Icon from '$lib/components/ui/Icon.svelte';
  import { learningProgress } from '$lib/components/learning/learningProgress.svelte';
  import { NAV_AREAS } from '$lib/data/navigation';
  import AllPages from './AllPages.svelte';
  import PathRow from './PathRow.svelte';
  import SearchTrigger from './SearchTrigger.svelte';
  import SectionRow from './SectionRow.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import { HeaderSheets, focusLeaves, sheetKeydown } from './headerLogic.svelte';
  import { areaCurrent, sectionRow } from './navRows';
  import { PageSections } from './pageSections.svelte';

  interface Props {
    /** Öffnet die Befehlspalette. */
    onsearch: () => void;
  }

  let { onsearch }: Props = $props();

  const sheets = new HeaderSheets();
  const sections = new PageSections();

  let headerElement = $state<HTMLElement | null>(null);

  // Erst nach der Hydration aus dem Speicher lesen — sonst wiche das
  // Client-Markup vom prerenderten ab.
  $effect(() => learningProgress.ensureLoaded());

  const pathname = $derived(page.url.pathname);
  const row = $derived(sectionRow(pathname));
  const step = $derived(learningProgress.currentStep(pathname));

  afterNavigate(() => {
    sheets.close();
    sections.read();
  });

  function handleDocumentClick(event: MouseEvent) {
    // `composedPath` statt `contains`: Der Schalter tauscht beim Klick sein
    // Symbol, das Ziel hängt dann nicht mehr im Dokument.
    const inside = headerElement !== null && event.composedPath().includes(headerElement);
    // Ein gewählter Link schließt das Blatt auch dann, wenn er auf der Seite bleibt.
    if (!inside || (event.target as Element | null)?.closest('a')) sheets.close();
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!sheets.open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      sheets.close(true);
      return;
    }
    const sheet = headerElement?.querySelector<HTMLElement>(`#kopf-${sheets.open}`);
    const links = Array.from(sheet?.querySelectorAll<HTMLElement>('a[href]') ?? []);
    sheetKeydown(
      event,
      links.filter((link) => link.offsetParent !== null)
    );
  }

  function handleFocusOut(event: FocusEvent) {
    if (focusLeaves(headerElement, event.relatedTarget)) sheets.close();
  }
</script>

<svelte:document onclick={handleDocumentClick} />
<svelte:window onscroll={() => sections.track()} />

<header class="header" bind:this={headerElement} onfocusout={handleFocusOut}>
  <!-- Sammelt nur Escape und Pfeiltasten der Schalter und Links. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="header__keys" onkeydown={handleKeydown}>
    <div class="row1">
      <a class="logo" href="/">
        <Icon name="activity" size={18} />
        Bandbreite
      </a>

      <nav class="areas" aria-label="Bereiche">
        {#each NAV_AREAS as area (area.id)}
          <a href={area.href} aria-current={areaCurrent(area, pathname)}>{area.label}</a>
        {/each}
      </nav>

      <div class="tools">
        <SearchTrigger onopen={onsearch} />
        <button
          type="button"
          class="hbtn all"
          aria-expanded={sheets.open === 'seiten'}
          aria-controls="kopf-seiten"
          onclick={(event) => sheets.toggle('seiten', event.currentTarget)}
        >
          <span class="all__text">Alle Seiten</span>
          <span class="all__chevron"><Icon name="chevron-down" size={14} /></span>
          <span class="all__menu"><Icon name={sheets.open === 'seiten' ? 'close' : 'menu'} size={20} /></span>
        </button>
        <ThemeToggle />
      </div>

      <AllPages open={sheets.open === 'seiten'} {pathname} />
    </div>

    {#if step}
      <PathRow {step} {sheets} {sections} />
    {:else if row}
      <SectionRow {row} {sheets} {sections} {pathname} />
    {/if}
  </div>
</header>

<style>
  .header {
    position: sticky;
    top: 0;
    z-index: 40;
    background-color: var(--color-surface);
    color: var(--color-ink);
    font-size: var(--font-size-sm);
  }

  .header__keys {
    position: relative;
  }

  .row1 {
    display: flex;
    align-items: stretch;
    height: 2.75rem;
    padding: 0 var(--page-gutter);
    border-bottom: 1px solid var(--color-line);
    background-color: var(--color-surface);
  }

  .logo {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-right: 1.75rem;
    font-size: 1rem;
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
    text-decoration: none;
  }

  .logo:hover {
    color: var(--color-brand);
  }

  .areas {
    display: flex;
  }

  .areas a {
    display: flex;
    align-items: center;
    padding: 0 0.875rem;
    font-size: var(--font-size-base);
    color: var(--color-ink-muted);
    text-decoration: none;
  }

  .areas a:hover {
    color: var(--color-brand);
  }

  .areas a[aria-current] {
    color: var(--color-ink);
    font-weight: var(--font-weight-semibold);
    box-shadow: inset 0 -3px 0 var(--color-brand);
  }

  .tools {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    margin-left: auto;
  }

  .all__menu {
    display: none;
  }

  /* ---- Gemeinsam für beide Zeilen: Schalter und Blätter ----
     `:where` hält die Spezifität niedrig, damit die Zeilen sie überschreiben. */
  .header :global(:is(a, button):focus-visible) {
    outline: 2px solid var(--color-focus-ring);
    outline-offset: -2px;
  }

  :global(:where(.header) .hbtn) {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    height: 2.25rem;
    padding: 0 0.625rem;
    border: 0;
    background: none;
    color: var(--color-ink-muted);
    font: inherit;
    white-space: nowrap;
    cursor: pointer;
  }

  :global(:where(.header) .hbtn:hover) {
    color: var(--color-brand);
  }

  :global(:where(.header) .hbtn:disabled) {
    color: var(--color-ink-faint);
    cursor: default;
  }

  :global(:where(.header) .sheet) {
    position: absolute;
    top: 100%;
    z-index: 1;
    max-height: calc(100vh - 6rem);
    overflow: auto;
    overscroll-behavior: contain;
    background-color: var(--color-surface);
    border: 1px solid var(--color-ink);
  }

  :global(:where(.header) .sheet[hidden]) {
    display: none;
  }

  @media (max-width: 63.99rem) {
    .row1 {
      height: 3rem;
      padding-right: 0;
    }

    .areas,
    .all__text,
    .all__chevron {
      display: none;
    }

    .all__menu {
      display: inline-flex;
    }

    .tools {
      gap: 0;
    }

    .all {
      order: 1;
      justify-content: center;
      width: 2.75rem;
      height: 2.75rem;
      padding: 0;
    }
  }

  /* Niedrige Fenster: nur Zeile 1 klebt, Zeile 2 läuft mit dem Inhalt weg. */
  @media (max-height: 43.74rem) {
    .header,
    .header__keys {
      display: contents;
    }

    .row1 {
      position: sticky;
      top: 0;
      z-index: 40;
    }
  }
</style>
