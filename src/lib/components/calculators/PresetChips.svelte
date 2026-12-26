<script lang="ts">
  /**
   * Chip-Gruppe für Voreinstellungen mit eindeutigem Aktiv-Zustand.
   *
   * Anders als die Presets in `NumberInput` vergleicht diese Gruppe **IDs**,
   * nicht Zahlenwerte. Zwei Chips mit demselben Wert (etwa „PKW" und
   * „Verkehrsflugzeug" mit je 100 m²) leuchten deshalb nie gleichzeitig.
   */
  import Button from '$lib/components/ui/Button.svelte';
  import { activePresetId, type PresetChip } from './presetChipsLogic.svelte';

  interface Props {
    /** Beschriftung der Gruppe für Screenreader */
    label: string;
    /** Sichtbarer Name vor den Knöpfen; auf dem Telefon läuft die Reihe waagerecht */
    title?: string;
    presets: PresetChip[];
    /** Aktueller Wert in der Basiseinheit */
    value: number;
    /** Zuletzt bewusst gewählte Preset-ID */
    chosenId?: string | null;
    onselect: (preset: PresetChip) => void;
    class?: string;
  }

  let { label, title, presets, value, chosenId = null, onselect, class: klass = '' }: Props = $props();

  let activeId = $derived(activePresetId(presets, value, chosenId));
</script>

<div class="preset-chips {klass}" class:preset-chips--row={title} role="group" aria-label={label}>
  {#if title}<span class="preset-chips__title" aria-hidden="true">{title}</span>{/if}
  {#each presets as preset (preset.id)}
    <Button
      size="sm"
      variant={title ? 'secondary' : activeId === preset.id ? 'primary' : 'ghost'}
      pressed={activeId === preset.id}
      title={preset.hint}
      onclick={() => onselect(preset)}
    >
      {preset.label}
    </Button>
  {/each}
</div>

<style>
  .preset-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  .preset-chips--row {
    align-items: center;
    margin-bottom: 0.5rem;
  }

  .preset-chips__title {
    min-width: 3.75rem;
    margin-right: 0.375rem;
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  @media (max-width: 799px) {
    .preset-chips--row {
      flex-wrap: nowrap;
      margin-inline: calc(-1 * var(--page-gutter));
      padding: 0.125rem var(--page-gutter);
      overflow-x: auto;
      scrollbar-width: none;
    }

    .preset-chips--row > :global(*) {
      flex: none;
    }
  }
</style>
