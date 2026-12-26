<script lang="ts">
  /** Merkregeln: dB-Stufe mit Leistungs- und Spannungsfaktor, gerechnet statt abgeschrieben. */
  import { shortNumber } from '$lib/components/plot';
  import { buildDecibelTable } from '$lib/utils/decibel';
  import { formatPowerDb } from '$lib/utils/formatting';
  import CalculatorSection from './CalculatorSection.svelte';

  interface Props {
    /** Eingestelltes Verhältnis in dB; der passende Eintrag wird markiert. */
    activeDb?: number;
  }

  let { activeDb }: Props = $props();

  const rows = buildDecibelTable().sort((a, b) => a.db - b.db);
</script>

<CalculatorSection title="Merkregeln">
  <ul>
    {#each rows as row (row.db)}
      <li aria-current={activeDb === row.db ? 'true' : undefined}>
        <strong>{formatPowerDb(row.db, 0, true)}</strong>
        <span>Leistung × {shortNumber(row.powerRatio)}</span>
        <span>Spannung × {shortNumber(row.voltageRatio)}</span>
      </li>
    {/each}
  </ul>
</CalculatorSection>

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
    gap: 0 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    padding: 0.375rem 0.5rem;
    border-bottom: 1px solid var(--color-line-subtle);
    font-size: var(--font-size-sm);
    line-height: 1.125rem;
    font-variant-numeric: tabular-nums;
    color: var(--color-ink-muted);
  }

  li[aria-current] {
    background-color: var(--color-brand-soft);
    color: var(--color-brand-ink);
  }

  strong,
  span {
    display: block;
  }

  strong {
    font-size: var(--font-size-base);
    line-height: 1.375rem;
    color: var(--color-ink);
  }
</style>
