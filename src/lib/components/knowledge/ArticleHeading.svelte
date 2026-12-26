<script lang="ts">
  /**
   * Überschrift eines Kapitelabschnitts über alle zwölf Spalten: Ebene 2 mit
   * kräftiger Linie darüber, Ebene 3 ohne. Den Abstand zum klebenden Kopf
   * setzt `scroll-padding-top` im Layout, nicht die Überschrift.
   */
  interface Props {
    title: string;
    /** Sprungmarke */
    id: string;
    level?: 2 | 3;
    /** Einleitender Satz in der Textbreite */
    description?: string;
  }

  let { title, id, level = 2, description }: Props = $props();
</script>

<div class="head head--l{level}">
  <svelte:element this={`h${level}`} {id} class="head__title">
    {title}
    <a class="head__anchor" href="#{id}" aria-label="Direktlink zum Abschnitt {title}">#</a>
  </svelte:element>
  {#if description}<p class="head__text">{description}</p>{/if}
</div>

<style>
  .head--l2 {
    padding-top: 0.625rem;
    border-top: 1px solid var(--color-line-head);
  }

  .head.head--l3 {
    margin-top: 1.5rem;
  }

  .head__title {
    margin: 0;
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .head--l2 .head__title {
    font-size: 1.25rem;
    line-height: 1.625rem;
  }

  .head--l3 .head__title {
    font-size: 1rem;
    line-height: 1.375rem;
  }

  .head__anchor {
    margin-left: 0.25rem;
    font-weight: var(--font-weight-normal);
    color: var(--color-brand);
    text-decoration: none;
    opacity: 0;
  }

  .head__title:hover .head__anchor,
  .head__anchor:focus-visible {
    opacity: 1;
  }

  .head__text {
    margin: 0.25rem 0 0;
    line-height: 1.5rem;
    color: var(--color-ink-muted);
  }

  @container article (min-width: 900px) {
    .head__text {
      width: calc((100% - 1.5rem) * 7 / 12);
    }
  }
</style>
