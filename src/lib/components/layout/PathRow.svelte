<script lang="ts">
  /**
   * Aktiver Lernpfad in der zweiten Kopfzeile.
   *
   * Übernimmt die Zeile, solange die Seite ein Schritt des aktiven Pfads ist:
   * Name, Schritt, Lernziel, zurück, weiter, erledigt, verlassen. Das Betreten
   * eines Schritts wird vermerkt, aber nicht als erledigt gezählt.
   */
  import Icon from '$lib/components/ui/Icon.svelte';
  import StepDoneCheckbox from '$lib/components/learning/StepDoneCheckbox.svelte';
  import { learningProgress, type CurrentStep } from '$lib/components/learning/learningProgress.svelte';
  import { learningPathHref } from '$lib/data/learningPaths';
  import type { HeaderSheets } from './headerLogic.svelte';
  import type { PageSections } from './pageSections.svelte';
  import HeaderRow from './HeaderRow.svelte';
  import SectionsMenu from './SectionsMenu.svelte';

  interface Props {
    step: CurrentStep;
    sheets: HeaderSheets;
    sections: PageSections;
  }

  let { step, sheets, sections }: Props = $props();

  $effect(() => learningProgress.visit(step.step.href));

  function handleDoneChange() {
    if (step.done) learningProgress.markOpen(step.step.href);
    else learningProgress.markDone(step.step.href);
  }
</script>

<HeaderRow>
  <nav class="path" aria-label="Lernpfad {step.path.title}">
    <a class="path__title" href={learningPathHref(step.path.id)}>
      <span class="sr-only">Lernpfad</span>
      {step.path.title}
    </a>
    <span class="path__count">{step.number} von {step.total}</span>

    {#if step.prev}
      <a class="path__step" href={step.prev.href} aria-label="Zurück zu {step.prev.title}">
        <Icon name="chevron-left" size={16} /><span class="wide">Zurück</span>
      </a>
    {/if}
    {#if step.next}
      <a class="path__step" href={step.next.href} aria-label="Weiter zu {step.next.title}">
        <span class="wide">Weiter</span><Icon name="chevron-right" size={16} />
      </a>
    {/if}
    <div class="path__done">
      <StepDoneCheckbox done={step.done} step={step.step.title} onchange={handleDoneChange} compact />
    </div>
    <button type="button" class="hbtn" aria-label="Lernpfad verlassen" onclick={() => learningProgress.leave()}>
      <Icon name="close" size={16} />
    </button>
    <span class="path__goal">Lernziel: {step.step.goal}</span>
  </nav>

  <SectionsMenu {sheets} {sections} />
</HeaderRow>

<style>
  .path {
    display: flex;
    align-items: stretch;
    min-width: 0;
    flex: 1;
  }

  .path > * {
    flex: none;
  }

  .path__title,
  .path__step {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    color: var(--color-ink-muted);
    text-decoration: none;
  }

  .path__title {
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .path__step {
    padding: 0 0.625rem;
  }

  .path__title:hover,
  .path__step:hover {
    color: var(--color-brand);
  }

  .path__count {
    display: flex;
    align-items: center;
    margin: 0 0.5rem 0 0.75rem;
    color: var(--color-ink-muted);
    font-variant-numeric: tabular-nums;
  }

  .path__done {
    display: flex;
    align-items: center;
    padding: 0 0.625rem;
  }

  .path__goal {
    flex: 0 1 auto;
    min-width: 0;
    align-self: center;
    margin-left: 0.75rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color-ink-subtle);
  }

  @media (max-width: 63.99rem) {
    .wide,
    .path__goal {
      display: none;
    }

    .path__title {
      margin-left: var(--page-gutter);
      flex: 0 1 auto;
      min-width: 0;
      display: block;
      align-self: center;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .path__count {
      margin-right: auto;
    }

    .path__step,
    .path .hbtn {
      justify-content: center;
      width: 2.75rem;
      padding: 0;
    }

    .path__done {
      padding: 0;
    }
  }
</style>
