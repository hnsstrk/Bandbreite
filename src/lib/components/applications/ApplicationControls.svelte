<script lang="ts">
  /** Bedienleiste: Kategorien hervorheben, Ausschnitt wählen, Leistungsart schalten; darunter die Legende. */
  import Button from '$lib/components/ui/Button.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { SERIES } from '$lib/components/plot';
  import { CATEGORIES, ENTRIES, type PowerClass } from './applicationModel';
  import { WINDOW_PRESETS, type ApplicationView } from './applicationView.svelte';
  import PowerKey from './PowerKey.svelte';

  interface Props {
    view: ApplicationView;
  }

  let { view }: Props = $props();

  const uid = $props.id();
  const windows = WINDOW_PRESETS.map(({ id, label }) => ({ value: id, label }));
  const reviewed = ENTRIES.filter((entry) => entry.review).length;
  const classCount = (kind: PowerClass) =>
    ENTRIES.filter((entry) => entry.plotted && entry.typical?.kind === kind).length;
  const CLASSES: { kind: PowerClass; label: string; count: number }[] = [
    { kind: 'radiated', label: 'abgestrahlt', count: classCount('radiated') },
    { kind: 'transmitter', label: 'am Sender', count: classCount('transmitter') }
  ];
  const SHIFTS = [
    { direction: -1, sign: '‹', label: 'Zu tieferen Frequenzen' },
    { direction: 1, sign: '›', label: 'Zu höheren Frequenzen' }
  ] as const;

  let isOpen = $state(false);
  const chosen = $derived(
    view.highlighted.flatMap((id, i) => {
      const category = CATEGORIES.find((entry) => entry.id === id);
      return category ? [{ ...category, color: SERIES[i] }] : [];
    })
  );
</script>

<div class="bar">
  <div class="group categories" role="group" aria-labelledby="{uid}-category">
    <span class="caption" id="{uid}-category">Hervorheben</span>
    <button
      type="button"
      class="fold"
      aria-expanded={isOpen}
      aria-controls="{uid}-list"
      onclick={() => (isOpen = !isOpen)}
    >
      {#each chosen as { id, label, color } (id)}
        <span class="chosen"><i style:background={color}></i>{label}</span>
      {:else}
        Kategorien hervorheben
      {/each}
      <span class="arrow" aria-hidden="true">{isOpen ? '▴' : '▾'}</span>
    </button>
    <span class="list" class:is-open={isOpen} id="{uid}-list">
      {#each CATEGORIES as { id, label, count } (id)}
        {@const color = SERIES[view.highlighted.indexOf(id)]}
        <Button pressed={color !== undefined} onclick={() => view.toggleCategory(id)}>
          {#if color}<i style:background={color}></i>{/if}{label} <span class="count">{count}</span>
        </Button>
      {/each}
    </span>
  </div>

  <div class="group" role="group" aria-labelledby="{uid}-window">
    <span class="caption" id="{uid}-window">Ausschnitt</span>
    <span class="presets">
      {#each WINDOW_PRESETS as { id, label } (id)}
        <Button pressed={view.presetId === id} onclick={() => view.selectPreset(id)}>{label}</Button>
      {/each}
    </span>
    <Select
      class="application-window"
      ariaLabel="Ausschnitt"
      placeholder="eigener Ausschnitt"
      options={windows}
      value={view.presetId ?? ''}
      onchange={(id) => view.selectPreset(id)}
    />
    <span class="shifts">
      {#each SHIFTS as { direction, sign, label } (direction)}
        <Button class="application-shift" {label} title={label} onclick={() => view.shift(direction)}>{sign}</Button>
      {/each}
    </span>
  </div>

  <div class="group" role="group" aria-labelledby="{uid}-class">
    <span class="caption" id="{uid}-class">Leistung</span>
    {#each CLASSES as { kind, label, count } (kind)}
      <Button pressed={view.classes[kind]} onclick={() => view.toggleClass(kind)}>
        <span class="mark"><PowerKey {kind} />{label} <span class="count">{count}</span></span>
      </Button>
    {/each}
  </div>
</div>

<p class="legend">
  <span>Zwischen gefüllt und offen liegt der Antennengewinn.</span>
  <span class="mark">
    <PowerKey kind="radiated" review /><PowerKey kind="transmitter" review />
    oder „?“: Wert wird geprüft ({reviewed}
    {reviewed === 1 ? 'Eintrag' : 'Einträge'})
  </span>
</p>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.75rem;
  }

  .group,
  .presets,
  .list {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
  }

  .shifts {
    display: flex;
    gap: 0.375rem;
  }

  .categories {
    width: 100%;
  }

  .caption {
    margin-right: 0.25rem;
    font-size: var(--font-size-sm);
    color: var(--color-ink-subtle);
  }

  .count {
    font-weight: var(--font-weight-normal);
    font-variant-numeric: tabular-nums;
    opacity: 0.75;
  }

  .mark {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
  }

  i {
    display: inline-block;
    width: 0.625rem;
    height: 0.625rem;
    margin-right: 0.375rem;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.125rem 1.5rem;
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .fold {
    display: none;
  }

  .bar :global(.application-shift) {
    min-width: 2rem;
    justify-content: center;
    font-size: var(--font-size-lg);
    line-height: 1;
  }

  .bar :global(.application-window) {
    display: none;
    flex: 1 1 8rem;
  }

  @media (max-width: 43.74rem) {
    .group {
      width: 100%;
    }

    .categories .caption,
    .presets,
    .list {
      display: none;
    }

    .list.is-open,
    .bar :global(.application-window) {
      display: flex;
    }

    .fold {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0 0.875rem;
      width: 100%;
      min-height: 2.5rem;
      padding: 0.25rem 0.625rem;
      border: 1px solid var(--color-line-strong);
      border-radius: var(--radius-sm);
      background: var(--color-surface);
      font-size: var(--font-size-sm);
      color: var(--color-ink);
      text-align: left;
    }

    .chosen {
      white-space: nowrap;
    }

    .arrow {
      margin-left: auto;
    }

    .bar :global(.application-shift) {
      min-width: 2.75rem;
    }
  }
</style>
