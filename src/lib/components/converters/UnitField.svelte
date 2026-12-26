<script lang="ts">
  /**
   * Zahlenfeld eines Umrechners mit Einheit. Anders als `ui/NumberInput` darf es leer sein
   * (`null`) und zeigt einen Wert, den auch das Nachbarfeld ändert.
   *
   * Beim Tippen bleibt der Text stehen, wie er eingegeben ist; erst nach dem Verlassen oder
   * nach einer Änderung von außen zeigt das Feld wieder den gerechneten Wert.
   */
  import { formatPrecisionNumber } from '$lib/utils/formatting';
  import { parseLocaleNumber } from '$lib/utils/handlers';

  interface Unit {
    id: string;
    symbol: string;
  }

  interface Props {
    id: string;
    label: string;
    /** Wert in der Grundeinheit; ändert er sich von außen, gilt der getippte Text nicht mehr */
    value: number | null;
    /** Rechnet in die gewählte Einheit um */
    show: (value: number) => number;
    units: readonly Unit[];
    unit: string;
    unitLabel: string;
    /** Eingetippte Zahl in der gewählten Einheit; gibt den neuen Wert in der Grundeinheit zurück */
    oninput: (entered: number | null) => number | null;
    onunitchange: (unit: string) => void;
  }

  let { id, label, value, show, units, unit, unitLabel, oninput, onunitchange }: Props = $props();

  /** Acht gültige Ziffern; ab 10⁹ Zehnerpotenz mit sechs Nachkommastellen */
  const PRECISION = 8;
  const POWER_FROM = 1e9;
  const POWER_DIGITS = 6;

  let draft = $state.raw<{ text: string; value: number | null } | null>(null);
  const typing = $derived(draft !== null && draft.value === value ? draft : null);
  const text = $derived(
    typing?.text ?? formatPrecisionNumber(value === null ? null : show(value), PRECISION, POWER_FROM, POWER_DIGITS)
  );
  const invalid = $derived(typing !== null && typing.value === null && typing.text.trim() !== '');

  function handleTyping(event: Event & { currentTarget: HTMLInputElement }) {
    const entered = event.currentTarget.value;
    const parsed = parseLocaleNumber(entered);
    draft = { text: entered, value: oninput(Number.isFinite(parsed) ? parsed : null) };
  }

  function handleUnit(event: Event & { currentTarget: HTMLSelectElement }) {
    draft = null;
    onunitchange(event.currentTarget.value);
  }
</script>

<div class="field">
  <label for={id}>{label}</label>
  <div class="row">
    <input
      {id}
      type="text"
      inputmode="decimal"
      autocomplete="off"
      value={text}
      aria-invalid={invalid || undefined}
      oninput={handleTyping}
      onblur={() => (draft = null)}
    />
    <select value={unit} aria-label={unitLabel} onchange={handleUnit}>
      {#each units as option (option.id)}<option value={option.id}>{option.symbol}</option>{/each}
    </select>
  </div>
</div>

<style>
  .field {
    min-width: 0;
  }

  label {
    display: block;
    margin-bottom: 0.1875rem;
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  .row {
    display: flex;
  }

  input,
  select {
    height: 2.25rem;
    border: 1px solid var(--color-line-strong);
    border-radius: var(--radius-control);
    background: var(--color-input);
    color: var(--color-ink);
    font: inherit;
    font-size: var(--font-size-base);
  }

  input {
    flex: 1;
    width: 100%;
    min-width: 0;
    padding: 0 0.625rem;
    border-right: 0;
    border-start-end-radius: 0;
    border-end-end-radius: 0;
    font-variant-numeric: tabular-nums;
  }

  input[aria-invalid='true'] {
    border: 2px solid var(--color-danger);
  }

  select {
    flex: none;
    padding: 0 0.25rem;
    border-start-start-radius: 0;
    border-end-start-radius: 0;
    background: var(--color-elevated);
    cursor: pointer;
  }

  @media (max-width: 47.99rem) {
    input,
    select {
      height: 2.5rem;
      font-size: 16px; /* verhindert den iOS-Zoom beim Fokussieren */
    }
  }
</style>
