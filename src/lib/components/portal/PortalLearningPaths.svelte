<script lang="ts">
  /**
   * Lernpfade auf der Startseite: je Zeile Name, Stufe und Dauer, die
   * Pflichtschritte als Kette und der Fortschritt dieses Geräts.
   */
  import { learningProgress } from '$lib/components/learning/learningProgress.svelte';
  import { LEARNING_PATHS, LEVEL_LABELS, learningPathHref, resolvePathSteps } from '$lib/data/learningPaths';

  // Fortschritt erst nach der Hydration einlesen (siehe learningProgress).
  $effect(() => learningProgress.ensureLoaded());

  const paths = LEARNING_PATHS.map((path) => {
    const steps = resolvePathSteps(path);
    const required = steps.filter((step) => !step.optional);
    return { ...path, href: learningPathHref(path.id), required, optional: steps.length - required.length };
  });
</script>

<section class="paths" aria-labelledby="lernpfade">
  <h2 id="lernpfade">Lernpfade</h2>
  <p>Vier geführte Reihenfolgen durch Kapitel und Rechner. Der Fortschritt bleibt auf diesem Gerät.</p>

  <ol>
    {#each paths as path (path.id)}
      {@const done = path.required.filter((step) => learningProgress.isDone(step.href, path.id)).length}
      <li>
        <div>
          <h3><a href={path.href}>{path.title}</a></h3>
          <p class="small">{LEVEL_LABELS[path.level]}, rund {path.durationMin} Minuten</p>
        </div>
        <p class="steps">{path.required.map((step) => step.title).join(' → ')}</p>
        <div class="small">
          <span class="bar" aria-hidden="true">
            {#each path.required as step (step.href)}
              <span class:done={learningProgress.isDone(step.href, path.id)}></span>
            {/each}
          </span>
          {done} von {path.required.length} Schritten{path.optional ? `, ${path.optional} zusätzlich` : ''}
        </div>
      </li>
    {/each}
  </ol>
</section>

<style>
  h2 {
    margin: 2.5rem 0 0.75rem;
    padding-top: 0.625rem;
    border-top: 1px solid var(--color-line-head);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    line-height: 1.3;
  }

  p {
    margin: 0;
    color: var(--color-ink-muted);
  }

  ol {
    list-style: none;
    margin: 0.75rem 0 0;
    padding: 0;
  }

  li {
    display: grid;
    gap: 0.25rem 2rem;
    padding: 0.75rem 0;
    border-top: 1px solid var(--color-line-subtle);
  }

  h3 {
    margin: 0;
    font-size: 1rem;
    font-weight: var(--font-weight-semibold);
    line-height: 1.4;
  }

  h3 a {
    color: var(--color-ink);
    text-decoration: none;
  }

  h3 a:hover {
    color: var(--color-brand);
    text-decoration: underline;
  }

  .small {
    font-size: 0.8125rem;
    color: var(--color-ink-muted);
  }

  .steps {
    font-size: var(--font-size-sm);
  }

  .bar {
    display: flex;
    gap: 2px;
    margin: 0.375rem 0 0.25rem;
  }

  .bar span {
    flex: 1;
    height: 0.375rem;
    border: 1px solid var(--color-line-strong);
  }

  .bar .done {
    border-color: var(--color-brand);
    background-color: var(--color-brand);
  }

  @media (min-width: 64rem) {
    li {
      grid-template-columns: 4fr 7fr 2fr;
      align-items: start;
    }
  }

  @media (max-width: 43.74rem) {
    h3 a {
      display: block;
      padding: 0.25rem 0;
    }
  }
</style>
