<script lang="ts">
  /** Ankreuzzeile eines Rechners, rechts wahlweise der Wert, den sie beiträgt. */
  interface Props {
    label: string;
    checked: boolean;
    /** Beitrag, z. B. „0,1 dB" */
    readout?: string;
  }

  let { label, checked = $bindable(), readout }: Props = $props();

  const id = $props.id();
</script>

<div class="toggle">
  <label for={id}><input {id} type="checkbox" bind:checked />{label}</label>
  {#if readout}<output for={id}>{readout}</output>{/if}
</div>

<style>
  .toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    min-height: 2.125rem;
  }

  label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: var(--font-size-sm);
    color: var(--color-ink);
    cursor: pointer;
  }

  input {
    width: 1rem;
    height: 1rem;
    margin: 0;
    accent-color: var(--color-brand);
  }

  output {
    font-size: 0.875rem;
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    color: var(--color-ink);
  }

  @media (max-width: 799px) {
    label {
      min-height: 2.75rem;
    }
  }
</style>
