<script lang="ts">
  /** Bedienleiste des Spektrums: Ausschnitt wählen, zoomen, zur Frequenz springen, Reihen schalten. */
  import Button from '$lib/components/ui/Button.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { WINDOW_PRESETS, type RowKey } from './spectrumData';
  import type { SpectrumView } from './spectrumView.svelte';

  interface Props {
    view: SpectrumView;
    frequencyHz: number;
  }

  let { view, frequencyHz }: Props = $props();

  const ROWS: { key: RowKey; label: string }[] = [
    { key: 'ieee', label: 'IEEE' },
    { key: 'itu', label: 'ITU' },
    { key: 'nato', label: 'NATO' },
    { key: 'service', label: 'Dienste' }
  ];

  const uid = $props.id();
  const options = WINDOW_PRESETS.map(({ id, label }) => ({ value: id, label }));
</script>

<div class="bar">
  <div class="group" role="group" aria-labelledby="{uid}-window">
    <span class="caption" id="{uid}-window">Ausschnitt</span>
    <span class="presets">
      {#each WINDOW_PRESETS as preset (preset.id)}
        <Button pressed={view.presetId === preset.id} onclick={() => view.selectPreset(preset.id, frequencyHz)}>
          {preset.label}
        </Button>
      {/each}
    </span>
    <Select
      class="spectrum-window"
      ariaLabel="Ausschnitt"
      placeholder="eigener Ausschnitt"
      {options}
      value={view.presetId ?? ''}
      onchange={(id) => view.selectPreset(id, frequencyHz)}
    />
    <span class="zoom">
      <Button
        class="spectrum-zoom"
        label="Herauszoomen"
        title="Herauszoomen"
        disabled={!view.canZoomOut}
        onclick={() => view.zoomOut(frequencyHz)}>−</Button
      >
      <Button
        class="spectrum-zoom"
        label="Hineinzoomen"
        title="Hineinzoomen"
        disabled={!view.canZoomIn}
        onclick={() => view.zoomIn(frequencyHz)}>+</Button
      >
    </span>
    {#if !view.isVisible(frequencyHz)}
      <Button onclick={() => view.follow(frequencyHz)}>Zur Frequenz</Button>
    {/if}
  </div>

  <div class="group" role="group" aria-labelledby="{uid}-rows">
    <span class="caption" id="{uid}-rows">Reihen</span>
    {#each ROWS as { key, label } (key)}
      <Button pressed={view.rows[key]} onclick={() => view.toggleRow(key)}>{label}</Button>
    {/each}
  </div>
</div>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.75rem;
  }

  .group,
  .presets,
  .zoom {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
  }

  .zoom {
    flex-wrap: nowrap;
  }

  .caption {
    margin-right: 0.25rem;
    font-size: var(--font-size-sm);
    color: var(--color-ink-subtle);
  }

  .bar :global(.spectrum-zoom) {
    min-width: 2rem;
    justify-content: center;
    font-size: var(--font-size-lg);
    line-height: 1;
  }

  .bar :global(.spectrum-window) {
    display: none;
    flex: 1 1 8rem;
  }

  @media (max-width: 43.74rem) {
    .group {
      width: 100%;
    }

    .presets {
      display: none;
    }

    .bar :global(.spectrum-window) {
      display: flex;
    }

    .bar :global(.spectrum-zoom) {
      min-width: 2.75rem;
    }
  }
</style>
