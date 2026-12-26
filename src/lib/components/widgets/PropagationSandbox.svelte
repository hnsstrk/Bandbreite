<script lang="ts">
  /** Radiohorizont: beginnt mit der Sichtverbindung. */
  import PropagationWidget from './PropagationWidget.svelte';
  import { PROPAGATION_LIMITS } from './PropagationModel';
</script>

<PropagationWidget
  title="Ausbreitungs-Sandkasten"
  start="sicht"
  startFrequencyHz={PROPAGATION_LIMITS.frequencyHz.default}
/>
