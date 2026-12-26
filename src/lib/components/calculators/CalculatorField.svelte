<script lang="ts">
  /**
   * Eingabezeile eines Rechners: Name, Regler, Zahlenfeld und Einheit.
   *
   * Während des Tippens gilt nur, was lesbar und erlaubt ist; sonst nennt die
   * Zeile darunter den erlaubten Bereich und der letzte gültige Wert bleibt.
   * Die Einheit folgt dem Wert (`pickUnit`), bis jemand sie selbst wählt.
   */
  import {
    SLIDER_RESOLUTION,
    clampToRange,
    formatFieldValue,
    fromBaseValue,
    parseFieldInput,
    positionToValue,
    roundToStep,
    valueToPosition,
    type UnitOption
  } from '$lib/components/ui/numberInputLogic.svelte';
  import { MINUS_SIGN } from '$lib/utils/formatting';

  interface Props {
    label: string;
    /** Wert in der Basiseinheit */
    value: number;
    min: number;
    max: number;
    /** Eine Einheit oder eine Auswahl */
    unit: string | UnitOption[];
    /** Schrittweite des linearen Reglers */
    step?: number;
    /** Logarithmischer Regler */
    log?: boolean;
    /** Kennung der passenden Einheit zu einem Wert */
    pickUnit?: (value: number) => string;
    /** Zweitangabe unter der Zeile, z. B. der Wert in Watt */
    hint?: string;
    onchange?: (value: number) => void;
  }

  let { label, value = $bindable(), min, max, unit, step, log = false, pickUnit, hint, onchange }: Props = $props();

  /** Umrechnungsreste an den Grenzen gelten noch als erlaubt. */
  const LIMIT_TOLERANCE = 1e-9;
  /** Gültige Ziffern beim Ziehen eines logarithmischen Reglers */
  const LOG_DIGITS = 3;
  /** Gültige Ziffern, ab denen Rundungsreste von Schritten wie 0,1 entfallen */
  const LINEAR_DIGITS = 12;
  /** Nachkommastellen im Zahlenfeld */
  const FIELD_DECIMALS = 6;

  const id = $props.id();
  /** Text im Feld, solange getippt wird */
  let draft = $state<string | null>(null);
  let chosenUnit = $state<string | null>(null);

  const units = $derived(typeof unit === 'string' ? [{ id: unit, symbol: unit, factor: 1 }] : unit);
  const active = $derived(units.find((entry) => entry.id === (chosenUnit ?? pickUnit?.(value))) ?? units[0]);
  const scale = $derived(log ? ('log' as const) : ('linear' as const));
  const inUnit = (base: number) => formatFieldValue(fromBaseValue(base, active.factor), FIELD_DECIMALS);

  /** Dieselbe Zahl zum Lesen und Vorlesen, mit echtem Minuszeichen */
  const readable = (base: number) => `${inUnit(base).replace('-', MINUS_SIGN)} ${active.symbol}`;

  const inRange = (candidate: number) =>
    candidate >= min - Math.abs(min) * LIMIT_TOLERANCE && candidate <= max + Math.abs(max) * LIMIT_TOLERANCE;
  const parsed = $derived(draft === null ? value : parseFieldInput(draft, active.factor));
  const invalid = $derived(parsed === null || !inRange(parsed));

  function apply(next: number) {
    if (next === value) return;
    value = next;
    onchange?.(next);
  }

  function handleTextInput(event: Event & { currentTarget: HTMLInputElement }) {
    // Beim Tippen bleibt die Einheit stehen, auch wenn der Wert eine andere nahelegt.
    chosenUnit ??= active.id;
    draft = event.currentTarget.value;
    const next = parseFieldInput(draft, active.factor);
    if (next !== null && inRange(next)) apply(clampToRange(next, min, max));
  }

  function handleTextCommit() {
    draft = null;
  }

  function handleSliderInput(event: Event & { currentTarget: HTMLInputElement }) {
    draft = null;
    const raw = positionToValue(Number(event.currentTarget.value), min, max, scale);
    const rounded = log
      ? Number(raw.toPrecision(LOG_DIGITS))
      : Number((step ? roundToStep(raw, step, min) : raw).toPrecision(LINEAR_DIGITS));
    apply(clampToRange(rounded, min, max));
  }

  function handleUnitChange(event: Event & { currentTarget: HTMLSelectElement }) {
    chosenUnit = event.currentTarget.value;
    draft = null;
  }
</script>

<div class="field">
  <label for={id}>{label}</label>
  <input
    type="range"
    min="0"
    max={SLIDER_RESOLUTION}
    value={valueToPosition(value, min, max, scale)}
    aria-label="{label}, Regler"
    aria-valuetext={readable(value)}
    oninput={handleSliderInput}
  />
  <input
    {id}
    type="text"
    inputmode="decimal"
    autocomplete="off"
    value={draft ?? inUnit(value)}
    aria-invalid={invalid ? 'true' : undefined}
    aria-describedby="{id}-note"
    oninput={handleTextInput}
    onchange={handleTextCommit}
    onblur={handleTextCommit}
  />
  {#if units.length > 1}
    <select aria-label="Einheit {label}" value={active.id} onchange={handleUnitChange}>
      {#each units as option (option.id)}
        <option value={option.id}>{option.symbol}</option>
      {/each}
    </select>
  {:else}
    <span class="field__unit">{active.symbol}</span>
  {/if}
  <p class="field__note" class:field__note--error={invalid} id="{id}-note" role={invalid ? 'status' : undefined}>
    {#if invalid}Erlaubt: {readable(min)} bis {readable(max)}{:else if hint}{hint}{/if}
  </p>
</div>

<style>
  .field {
    display: grid;
    grid-template-columns: 7rem minmax(0, 1fr) 4.125rem 3.25rem;
    gap: 0 0.5rem;
    align-items: center;
    min-height: 2.125rem;
  }

  label {
    font-size: var(--font-size-sm);
    line-height: 1rem;
    color: var(--color-ink);
  }

  input[type='text'],
  select {
    width: 100%;
    min-width: 0;
    height: 1.75rem;
    border: 1px solid var(--color-line-strong);
    border-radius: var(--radius-control);
    background-color: var(--color-input);
    font-family: inherit;
    color: var(--color-ink);
  }

  input[type='text'] {
    padding: 0 0.4375rem;
    font-size: 0.875rem;
    font-weight: var(--font-weight-medium);
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  input[aria-invalid='true'] {
    border-width: 2px;
    border-color: var(--color-ink);
  }

  select {
    padding: 0 0.125rem;
    font-size: var(--font-size-sm);
    cursor: pointer;
  }

  .field__unit {
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .field__note {
    grid-column: 1 / -1;
    margin: 0;
    font-size: var(--font-size-xs);
    line-height: 1rem;
    text-align: right;
    font-variant-numeric: tabular-nums;
    color: var(--color-ink-subtle);
  }

  .field__note--error {
    color: var(--color-ink);
  }

  @media (max-width: 1023px) {
    .field {
      grid-template-columns: 6rem minmax(0, 1fr) 3.75rem 3.125rem;
    }
  }

  @media (max-width: 799px) {
    .field {
      grid-template-columns: 7.375rem minmax(0, 1fr) 4.75rem 3.625rem;
      min-height: 2.875rem;
    }

    input[type='text'],
    select {
      height: 2.5rem;
      font-size: 16px; /* verhindert den iOS-Zoom beim Fokussieren */
    }
  }
</style>
