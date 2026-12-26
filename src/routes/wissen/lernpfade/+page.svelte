<script lang="ts">
  /**
   * Übersicht der Lernpfade.
   *
   * Jeder Pfad verkettet vorhandene Kapitel und Rechner zu einer Reihenfolge;
   * die Kacheln zeigen Stufe, Dauer und den eigenen Fortschritt.
   */
  import Button from '$lib/components/ui/Button.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import PageHero from '$lib/components/ui/PageHero.svelte';
  import RelatedTopics from '$lib/components/ui/RelatedTopics.svelte';
  import LearningPathCard from '$lib/components/learning/LearningPathCard.svelte';
  import { learningProgress } from '$lib/components/learning/learningProgress.svelte';
  import { LEARNING_PATHS, learningPathHref } from '$lib/data/learningPaths';

  const HREF = '/wissen/lernpfade/';

  // Fortschritt erst nach der Hydration einlesen (siehe learningProgress).
  $effect(() => learningProgress.ensureLoaded());

  const active = $derived(learningProgress.activePath);

  function handleResetClick() {
    learningProgress.reset();
  }
</script>

<div class="page-content">
  <PageHero
    title="Lernpfade"
    lead="Geführte Reihenfolgen durch die Kapitel — mit Lernziel je Schritt und gerätelokalem Fortschritt."
  />

  {#if active}
    <Callout tone="info" title={`Aktiver Pfad: ${active.title}`}>
      Auf jeder Seite dieses Pfads zeigt die zweite Kopfzeile Schritt und Lernziel, dazu zurück, weiter und erledigt.
      <a href={learningPathHref(active.id)}>Alle Schritte ansehen</a>.
    </Callout>
  {/if}

  <ul class="path-list">
    {#each LEARNING_PATHS as path (path.id)}
      <li>
        <LearningPathCard {path} level={2} />
      </li>
    {/each}
  </ul>

  <p class="progress-note">
    Aktiver Pfad und abgehakte Schritte liegen nur im lokalen Speicher dieses Browsers — sie werden nicht übertragen und
    stehen auf anderen Geräten nicht zur Verfügung.
    <Button size="sm" variant="ghost" icon="reset" onclick={handleResetClick}>Fortschritt zurücksetzen</Button>
  </p>

  <RelatedTopics href={HREF} />
</div>

<style>
  .page-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .path-list {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--color-line-head);
  }

  .progress-note {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-subtle);
  }
</style>
