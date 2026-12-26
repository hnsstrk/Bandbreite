<script lang="ts">
  /**
   * Nachschlagen, Rechnen und Verstehen auf der Startseite: jede Seite genau
   * einmal, Rechner in ihren vier Gruppen. Alles stammt aus dem
   * Navigationsbaum. Unter 44 rem bleibt je Zeile nur der Name.
   */
  import { getHubChildren, groupNodes, NAV_AREAS } from '$lib/data/navigation';
  import { LEARNING_PATHS_HREF } from '$lib/data/learningPaths';

  const areas = NAV_AREAS.map((area) => ({
    ...area,
    // Die Lernpfade haben auf der Startseite ihren eigenen Abschnitt.
    groups: groupNodes(getHubChildren(area.href).filter((node) => node.href !== LEARNING_PATHS_HREF))
  })).filter((area) => area.groups.length > 0);
</script>

<div class="areas">
  {#each areas as area (area.id)}
    <section aria-labelledby="bereich-{area.id}">
      <h2 id="bereich-{area.id}"><a href={area.href}>{area.label}</a></h2>
      <div class:grouped={area.groups.length > 1}>
        {#each area.groups as group (group.label)}
          <div class="group">
            {#if group.label}<h3>{group.label}</h3>{/if}
            <ul>
              {#each group.nodes as node (node.id)}
                <li>
                  <a href={node.href}>
                    <span class="name">{node.label}</span>
                    <span class="hint">{node.hint}</span>
                  </a>
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>
    </section>
  {/each}
</div>

<style>
  .areas {
    display: grid;
    gap: 0 2rem;
  }

  h2 {
    margin: 2.5rem 0 0.75rem;
    padding-top: 0.625rem;
    border-top: 1px solid var(--color-line-head);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    line-height: 1.3;
  }

  h2 a {
    color: var(--color-ink);
    text-decoration: none;
  }

  h2 a::after {
    content: ' ›';
    color: var(--color-brand);
  }

  h2 a:hover {
    color: var(--color-brand);
  }

  h3 {
    margin: 0;
    padding: 0.25rem 0;
    font-size: 0.8125rem;
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink-subtle);
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  li a {
    display: block;
    padding: 0.375rem 0;
    border-bottom: 1px solid var(--color-line-subtle);
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
    color: var(--color-ink-muted);
    text-decoration: none;
  }

  .name {
    display: block;
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .hint {
    display: block;
  }

  li a:hover .name {
    color: var(--color-brand);
    text-decoration: underline;
  }

  .grouped {
    columns: 2;
    column-gap: 1.5rem;
  }

  .group {
    break-inside: avoid;
  }

  .grouped .group {
    padding-bottom: 0.875rem;
  }

  @media (min-width: 64rem) {
    .areas {
      grid-template-columns: 4fr 5fr 4fr;
    }
  }

  @media (max-width: 43.74rem) {
    .grouped {
      columns: 1;
    }

    .hint {
      display: none;
    }

    li a {
      padding: 0.75rem 0;
    }
  }
</style>
