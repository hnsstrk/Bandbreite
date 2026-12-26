<script lang="ts">
  /** Einzelheiten eines Frequenzbandes unter seiner Tabellenzeile. */
  import { getPropagationModeDescriptionDE, type FrequencyBandDetail } from '$lib/data/frequencyBands';

  interface Props {
    band: FrequencyBandDetail;
  }

  let { band }: Props = $props();
</script>

<div class="bd">
  <p><strong>{getPropagationModeDescriptionDE(band.propagationMode)}:</strong> {band.propagationDE}</p>
  {#if band.notes}<p><strong>Hinweis:</strong> {band.notes}</p>{/if}
</div>

<style>
  .bd {
    padding-bottom: 0.5rem;
  }

  p {
    max-width: 60rem;
    margin: 0 0 0.375rem;
    color: var(--color-ink-muted);
  }

  strong {
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }
</style>
