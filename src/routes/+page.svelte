<script lang="ts">
  /**
   * Startseite: Suche, das ganze Spektrum als Streifen, die drei Bereiche und
   * die Lernpfade. Jeder Eintrag steht genau einmal, alles stammt aus der
   * Navigations-Registry.
   */
  import PortalAreas from '$lib/components/portal/PortalAreas.svelte';
  import PortalLearningPaths from '$lib/components/portal/PortalLearningPaths.svelte';
  import PortalSearch from '$lib/components/portal/PortalSearch.svelte';
  import PortalSpectrum from '$lib/components/portal/PortalSpectrum.svelte';
</script>

<div class="intro">
  <div>
    <h1>Bandbreite</h1>
    <p>Funk und Spektrum nachschlagen, rechnen und verstehen.</p>
  </div>
  <PortalSearch />
</div>

<PortalSpectrum />
<PortalAreas />
<PortalLearningPaths />

<style>
  .intro {
    display: grid;
    gap: 0.75rem 2.5rem;
    margin-bottom: 1.5rem;
  }

  h1 {
    margin: 0;
    font-size: 1.75rem;
    font-weight: var(--font-weight-semibold);
    line-height: 1.2;
    letter-spacing: -0.01em;
  }

  p {
    margin: 0.25rem 0 0;
    color: var(--color-ink-muted);
  }

  @media (min-width: 64rem) {
    .intro {
      grid-template-columns: 5fr 7fr;
      align-items: start;
    }
  }
</style>
