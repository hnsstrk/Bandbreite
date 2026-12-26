<script lang="ts" module>
  /** Ein Wert der Ergebnisleiste */
  export interface Reading {
    label: string;
    value: string;
    /** Kleine Zweitangabe, z. B. der Wert in Watt */
    detail?: string;
    /** Der Wert steht im Diagramm in Orange */
    marker?: boolean;
    /** Eigener Rechengang: durch eine Linie von den übrigen Werten getrennt */
    apart?: boolean;
  }

  /** Antwort in Worten neben dem Hauptwert */
  export interface Verdict {
    status: 'ja' | 'nein' | 'unklar';
    title: string;
    text?: string;
  }
</script>

<script lang="ts">
  /**
   * Ergebnisleiste eines Rechners: ein Hauptwert, sein Urteil, wenige Nebenwerte.
   * Auf dem Telefon klebt der Hauptwert unter der Navigation.
   */
  import MathText from '$lib/components/ui/MathText.svelte';

  interface Props {
    result: Omit<Reading, 'marker' | 'apart'>;
    verdict?: Verdict;
    readings: Reading[];
  }

  let { result, verdict, readings }: Props = $props();

  const ICONS = { ja: 'M5 11l4 5 8-10', nein: 'M6 6l10 10M16 6L6 16', unklar: 'M11 5v7M11 14v3' } as const;
</script>

<section class="calc__result" aria-label="Ergebnis">
  <div class="calc__main">
    <dl>
      <div class="calc__value">
        <dt>{result.label}</dt>
        <dd>{result.value}</dd>
      </div>
    </dl>
    {#if verdict}
      <p class="calc__verdict" role="status">
        <svg width="22" height="22" aria-hidden="true"><path d={ICONS[verdict.status]} /></svg>
        <span
          ><strong>{verdict.title}</strong>{#if verdict.text}<span>{verdict.text}</span>{/if}</span
        >
      </p>
    {:else if result.detail}
      <p class="calc__detail">{result.detail}</p>
    {/if}
  </div>
  {#if readings.length > 0}
    <dl class="calc__readings">
      {#each readings as reading (reading.label)}
        <div class:calc__apart={reading.apart}>
          <dt><MathText text={reading.label} /></dt>
          <dd class:calc__marker={reading.marker}>
            {reading.value}{#if reading.detail}<small>{reading.detail}</small>{/if}
          </dd>
        </div>
      {/each}
    </dl>
  {/if}
</section>

<style>
  dl,
  dd,
  p {
    margin: 0;
  }

  .calc__result {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 2.5rem;
    margin-bottom: 1rem;
    padding: 0.5rem 0;
    border-top: 1px solid var(--color-line-head);
    border-bottom: 1px solid var(--color-line);
  }

  .calc__main {
    display: flex;
    align-items: center;
    gap: 0.25rem 1.5rem;
  }

  dt {
    font-size: var(--font-size-xs);
    line-height: 1rem;
    color: var(--color-ink-subtle);
  }

  dd {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    line-height: 1.5rem;
    font-variant-numeric: tabular-nums;
    color: var(--color-ink);
  }

  .calc__value {
    min-width: 8.25rem;
  }

  .calc__value dd {
    font-size: var(--font-size-3xl);
    font-weight: var(--font-weight-heading);
    line-height: 2rem;
    white-space: nowrap;
  }

  .calc__verdict {
    display: flex;
    align-items: center;
    gap: 0.625rem;
  }

  .calc__verdict svg {
    flex: none;
    border: 1.5px solid var(--color-ink);
    border-radius: var(--radius-control);
  }

  .calc__verdict path {
    fill: none;
    stroke: var(--color-ink);
    stroke-width: 2;
  }

  .calc__verdict strong,
  .calc__verdict span span {
    display: block;
  }

  .calc__verdict strong {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-heading);
    line-height: 1.375rem;
    color: var(--color-ink);
  }

  .calc__verdict span span,
  .calc__detail {
    font-size: var(--font-size-sm);
    line-height: 1.125rem;
    color: var(--color-ink-muted);
  }

  .calc__readings {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 2.5rem;
  }

  .calc__readings small {
    margin-left: 0.375rem;
    font-size: var(--font-size-sm);
    font-weight: 400;
    color: var(--color-ink-muted);
  }

  .calc__apart {
    padding-left: 2.5rem;
    border-left: 1px solid var(--color-line-strong);
  }

  .calc__readings .calc__marker {
    color: var(--color-marker);
  }

  @media (max-width: 799px) {
    /* Der Hauptwert klebt über die ganze Seite, nicht nur in seinem Abschnitt. */
    .calc__result {
      display: contents;
    }

    .calc__main {
      position: sticky;
      top: 5.75rem;
      z-index: 10;
      margin-inline: calc(-1 * var(--page-gutter));
      padding: 0.375rem var(--page-gutter);
      border-top: 1px solid var(--color-line-head);
      border-bottom: 1px solid var(--color-line);
      background-color: var(--color-base);
    }

    .calc__readings {
      gap: 0.5rem 1.5rem;
      padding: 0.5rem 0 0.75rem;
    }

    /* Auf dem Telefon steht der Wert in einer eigenen Zeile. */
    .calc__apart {
      flex-basis: 100%;
      padding: 0.5rem 0 0;
      border-top: 1px solid var(--color-line);
      border-left: 0;
    }
  }

  /* Bei wenig Höhe klebt nur die erste Zeile der Navigation. */
  @media (max-width: 799px) and (max-height: 43.74rem) {
    .calc__main {
      top: 3rem;
    }
  }
</style>
