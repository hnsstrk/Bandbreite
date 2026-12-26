<script lang="ts">
  /** Einzelheiten einer Funkanwendung: alle hinterlegten Angaben und die nächsten Schritte. */
  import Button from '$lib/components/ui/Button.svelte';
  import { centerHz, type Entry } from './applicationModel';
  import { factsOf } from './applicationText';

  interface Props {
    entry: Entry;
    onshow: () => void;
    onclose: () => void;
    /** Fehlt, wenn die Einzelheiten schon in der Liste stehen */
    onlist?: () => void;
  }

  let { entry, onshow, onclose, onlist }: Props = $props();

  const center = $derived(Math.round(centerHz(entry)));
</script>

{#if entry.review}
  <p class="review"><strong>Wert wird geprüft.</strong> {entry.review}</p>
{/if}
<dl>
  {#each factsOf(entry) as [term, text] (term)}
    <div>
      <dt>{term}</dt>
      <dd>{text}</dd>
    </div>
  {/each}
</dl>
<div class="actions">
  <Button onclick={onshow}>Ausschnitt hierher</Button>
  <Button href="/spektrum/?f={center}">Im Spektrum zeigen</Button>
  <Button href="/rechner/fspl/?f={center}">Freiraumdämpfung rechnen</Button>
  {#if onlist}<Button onclick={onlist}>In der Liste zeigen</Button>{/if}
  <Button onclick={onclose}>Auswahl aufheben</Button>
</div>

<style>
  .review {
    margin: 0 0 0.625rem;
    padding-left: 0.625rem;
    border-left: 3px solid var(--color-warning);
    color: var(--color-ink-muted);
  }

  .review strong {
    color: var(--color-ink);
  }

  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
    gap: 0.5rem 1.5rem;
    margin: 0 0 0.75rem;
  }

  dt {
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  dd {
    margin: 0;
    color: var(--color-ink);
    overflow-wrap: anywhere;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }
</style>
