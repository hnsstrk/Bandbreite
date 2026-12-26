<script lang="ts">
  /**
   * Suchfeld der Startseite mit Vorschlagsliste (Combobox-Muster der WAI-ARIA
   * Practices): Der Fokus bleibt im Feld, Pfeiltasten wählen, Enter öffnet den
   * gewählten oder den ersten Treffer, Escape schließt die Liste.
   */
  import { goto } from '$app/navigation';
  import Button from '$lib/components/ui/Button.svelte';
  import { portalHits, type PortalHit } from './portalSearch';

  const EXAMPLES = ['2,4 GHz', 'Kanal 16', 'dBm'];

  const id = $props.id();
  const listId = `${id}-treffer`;
  const optionId = (index: number) => `${id}-treffer-${index}`;

  let query = $state('');
  let open = $state(false);
  let active = $state(-1);
  let field = $state<HTMLInputElement | null>(null);
  let root = $state<HTMLElement | null>(null);

  const hits = $derived<PortalHit[]>(portalHits(query));
  const shown = $derived(open && query.trim() !== '');

  function show() {
    open = true;
    active = -1;
  }

  function hide() {
    open = false;
    active = -1;
  }

  function move(step: 1 | -1) {
    if (hits.length === 0) return;
    if (!open) show();
    active = active < 0 && step < 0 ? hits.length - 1 : (active + step + hits.length) % hits.length;
    document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' });
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Enter') {
      const hit = hits[active] ?? hits[0];
      if (!hit) return;
      event.preventDefault();
      hide();
      goto(hit.href);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      hide();
    }
  }

  function handleExampleClick(example: string) {
    query = example;
    field?.focus();
    show();
  }

  function handleFocusOut(event: FocusEvent) {
    if (!root?.contains(event.relatedTarget as Node | null)) hide();
  }
</script>

<div class="search" role="search" bind:this={root} onfocusout={handleFocusOut}>
  <label class="search__label" for={id}>Suchen</label>
  <div class="search__frame">
    <input
      {id}
      bind:this={field}
      bind:value={query}
      type="search"
      role="combobox"
      aria-expanded={shown}
      aria-controls={listId}
      aria-autocomplete="list"
      aria-activedescendant={shown && active >= 0 ? optionId(active) : undefined}
      autocomplete="off"
      placeholder="Frequenz, Band, Dienst oder Begriff"
      oninput={show}
      onfocus={show}
      onkeydown={handleKeydown}
    />
    <div class="search__list" id={listId} role="listbox" aria-label="Treffer" tabindex="-1" hidden={!shown}>
      {#each hits as hit, index (hit.id)}
        <a
          id={optionId(index)}
          class="hit"
          role="option"
          aria-selected={index === active}
          tabindex="-1"
          href={hit.href}
          onclick={hide}
        >
          <span class="hit__title">{hit.title}</span>
          <span class="hit__sub">{hit.subtitle ?? ''}</span>
          <span class="hit__kind">{hit.kind}</span>
        </a>
      {:else}
        <div class="search__empty" role="option" aria-selected="false" aria-disabled="true">
          Kein Treffer für „{query}“. Vielleicht hilft ein kürzerer Begriff oder eine Frequenz, etwa 433 MHz.
        </div>
      {/each}
    </div>
  </div>
  <div class="search__examples">
    <span>Zum Beispiel</span>
    {#each EXAMPLES as example (example)}
      <Button size="sm" onclick={() => handleExampleClick(example)}>{example}</Button>
    {/each}
  </div>
</div>

<style>
  .search__label {
    display: block;
    margin-bottom: 0.25rem;
    font-size: 0.8125rem;
    color: var(--color-ink-subtle);
  }

  .search__frame {
    position: relative;
  }

  input {
    width: 100%;
    height: 3.25rem;
    padding: 0 0.875rem;
    border: 1px solid var(--color-ink);
    border-radius: var(--radius-control);
    background-color: var(--color-surface);
    color: var(--color-ink);
    font: inherit;
    font-size: 1.1875rem;
  }

  input::placeholder {
    color: var(--color-ink-subtle);
  }

  input:focus-visible {
    outline: 2px solid var(--color-focus-ring);
    outline-offset: 2px;
  }

  .search__list {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    z-index: 10;
    max-height: 26rem;
    margin-top: -1px;
    overflow: auto;
    border: 1px solid var(--color-ink);
    background-color: var(--color-surface);
  }

  .search__list[hidden] {
    display: none;
  }

  .search__empty {
    margin: 0;
    padding: 0.75rem 0.875rem;
    font-size: var(--font-size-sm);
  }

  .hit {
    display: grid;
    grid-template-columns: minmax(0, auto) minmax(0, 1fr) auto;
    gap: 0 0.75rem;
    align-items: baseline;
    padding: 0.5625rem 0.875rem;
    border-top: 1px solid var(--color-line-subtle);
    font-size: var(--font-size-sm);
    color: var(--color-ink);
    text-decoration: none;
  }

  .hit:first-child {
    border-top: 0;
  }

  .hit:hover,
  .hit[aria-selected='true'] {
    background-color: var(--color-brand-soft);
    color: var(--color-brand-ink);
  }

  .hit__title {
    font-weight: var(--font-weight-semibold);
  }

  .hit__sub {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.8125rem;
    color: var(--color-ink-muted);
  }

  .hit__kind {
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  .hit:is(:hover, [aria-selected='true']) :is(.hit__sub, .hit__kind) {
    color: inherit;
  }

  .search__examples {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
    margin-top: 0.5rem;
    font-size: 0.8125rem;
    color: var(--color-ink-subtle);
  }

  .search__examples span {
    margin-right: 0.25rem;
  }

  @media (max-width: 43.74rem) {
    .hit {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .hit__sub {
      grid-row: 2;
      grid-column: 1 / 3;
    }
  }
</style>
