<script lang="ts">
  /** Auswahlzeile eines Rechners: Name links, Auswahlfeld über die übrige Breite. */
  interface Props {
    label: string;
    value: string;
    options: readonly { value: string; label: string }[];
    hint?: string;
    onchange?: (value: string) => void;
  }

  let { label, value = $bindable(), options, hint, onchange }: Props = $props();

  const id = $props.id();

  function handleSelectChange(event: Event & { currentTarget: HTMLSelectElement }) {
    value = event.currentTarget.value;
    onchange?.(value);
  }
</script>

<div class="choice">
  <label for={id}>{label}</label>
  <select {id} {value} aria-describedby={hint ? `${id}-hint` : undefined} onchange={handleSelectChange}>
    {#each options as option (option.value)}
      <option value={option.value}>{option.label}</option>
    {/each}
  </select>
  {#if hint}<p id="{id}-hint">{hint}</p>{/if}
</div>

<style>
  .choice {
    display: grid;
    grid-template-columns: 7rem minmax(0, 1fr);
    gap: 0 0.5rem;
    align-items: center;
    min-height: 2.125rem;
  }

  label {
    font-size: var(--font-size-sm);
    line-height: 1rem;
    color: var(--color-ink);
  }

  select {
    width: 100%;
    min-width: 0;
    height: 1.75rem;
    padding: 0 0.25rem;
    border: 1px solid var(--color-line-strong);
    border-radius: var(--radius-control);
    background-color: var(--color-input);
    font-family: inherit;
    font-size: var(--font-size-sm);
    color: var(--color-ink);
    cursor: pointer;
  }

  p {
    grid-column: 1 / -1;
    margin: 0;
    font-size: var(--font-size-xs);
    line-height: 1rem;
    color: var(--color-ink-subtle);
  }

  @media (max-width: 1023px) {
    .choice {
      grid-template-columns: 6rem minmax(0, 1fr);
    }
  }

  @media (max-width: 799px) {
    .choice {
      grid-template-columns: 7.375rem minmax(0, 1fr);
      min-height: 2.875rem;
    }

    select {
      height: 2.5rem;
      font-size: 16px; /* verhindert den iOS-Zoom beim Fokussieren */
    }
  }
</style>
