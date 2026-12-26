<script lang="ts" module>
  export interface ChainItem {
    id: string;
    label: string;
    /** Wer oder was dahintersteht */
    detail: string;
    /** Erklärtext, erscheint unter der Kette */
    text: string;
  }
</script>

<script lang="ts">
  /**
   * Nummerierte Schrittkette: gleich breite Schritte nebeneinander, schmal
   * untereinander. Der aktive Schritt ist hervorgehoben und unter der Kette
   * erklärt.
   */
  interface Props {
    items: readonly ChainItem[];
    active: number;
    label: string;
    onselect: (index: number) => void;
  }

  let { items, active, label, onselect }: Props = $props();
</script>

<ol class="chain" aria-label={label} style="--count: {items.length}">
  {#each items as item, index (item.id)}
    <li>
      <button type="button" aria-pressed={index === active} onclick={() => onselect(index)}>
        <strong>{index + 1}. {item.label}</strong>
        <span>{item.detail}</span>
      </button>
    </li>
  {/each}
</ol>
<p class="text"><strong>{items[active].label}:</strong> {items[active].text}</p>

<style>
  .chain {
    display: grid;
    grid-template-columns: repeat(var(--count), minmax(0, 1fr));
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    position: relative;
    display: grid;
  }

  button {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    margin-right: -1px;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--color-line-strong);
    background: none;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
    text-align: left;
    color: var(--color-ink-muted);
    cursor: pointer;
  }

  button:hover {
    background-color: var(--color-hover);
  }

  button[aria-pressed='true'] {
    z-index: 1;
    border-color: var(--color-brand);
    background-color: var(--color-brand-soft);
  }

  button strong,
  .text strong {
    color: var(--color-ink);
  }

  /* Pfeilspitze zum nächsten Schritt */
  li:not(:last-child)::after {
    content: '';
    position: absolute;
    z-index: 2;
    top: 50%;
    right: -0.3125rem;
    width: 0.5rem;
    height: 0.5rem;
    border: solid var(--color-ink-muted);
    border-width: 1.5px 1.5px 0 0;
    background-color: var(--color-surface);
    transform: translateY(-50%) rotate(45deg);
  }

  .text {
    min-height: 2.5rem;
    margin: 0.5rem 0 0;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
    color: var(--color-ink-muted);
  }

  @media (max-width: 767px) {
    .chain {
      grid-template-columns: minmax(0, 1fr);
    }

    button {
      margin: 0 0 -1px;
    }

    li:not(:last-child)::after {
      top: auto;
      right: 50%;
      bottom: -0.25rem;
      transform: rotate(135deg);
    }

    .text {
      min-height: 6.25rem;
    }
  }
</style>
