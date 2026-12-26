<script lang="ts">
  /**
   * Ankreuzfeld „Schritt erledigt“. Offen: leeres Kästchen mit der Aufforderung,
   * erledigt: Haken und „Erledigt“. Den Zustand meldet das native Kästchen,
   * der Schrittname steht für die Sprachausgabe dahinter.
   */
  interface Props {
    done: boolean;
    /** Titel des Schritts */
    step: string;
    onchange: () => void;
    /** Auf schmalen Schirmen nur das Kästchen zeigen */
    compact?: boolean;
  }

  let { done, step, onchange, compact = false }: Props = $props();
</script>

<label class="done" class:done--compact={compact}>
  <input class="checkbox done__box" type="checkbox" checked={done} {onchange} />
  <span class="done__text">{done ? 'Erledigt' : 'Als erledigt markieren'}<span class="sr-only">: {step}</span></span>
</label>

<style>
  .done {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    min-height: 1.875rem;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
    white-space: nowrap;
    cursor: pointer;
  }

  .done:hover {
    color: var(--color-brand);
  }

  .done:has(:checked) {
    color: var(--color-brand-ink);
    font-weight: var(--font-weight-semibold);
  }

  .done__box {
    flex: none;
    margin: 0;
  }

  @media (max-width: 63.99rem) {
    .done {
      min-height: 2.75rem;
    }

    .done--compact {
      justify-content: center;
      width: 2.75rem;
    }

    .done--compact .done__text {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  }
</style>
