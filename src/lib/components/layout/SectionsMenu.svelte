<script lang="ts">
  /**
   * „Auf dieser Seite": Schalter mit dem Namen des aktuellen Abschnitts und
   * dem Blatt aller Abschnitte. Erscheint erst ab zwei Abschnitten.
   */
  import Icon from '$lib/components/ui/Icon.svelte';
  import type { HeaderSheets } from './headerLogic.svelte';
  import type { PageSections } from './pageSections.svelte';

  interface Props {
    sheets: HeaderSheets;
    sections: PageSections;
  }

  let { sheets, sections }: Props = $props();
</script>

{#if sections.items.length > 1}
  <button
    type="button"
    class="hbtn trigger"
    aria-expanded={sheets.open === 'abschnitte'}
    aria-controls="kopf-abschnitte"
    onclick={(event) => sheets.toggle('abschnitte', event.currentTarget)}
  >
    {#if sections.active}<span class="sr-only">Auf dieser Seite:</span>{/if}
    <span class="trigger__label">{sections.active?.label ?? 'Auf dieser Seite'}</span>
    <Icon name="chevron-down" size={14} />
  </button>
  <nav
    class="sheet list list--right"
    id="kopf-abschnitte"
    aria-label="Auf dieser Seite"
    hidden={sheets.open !== 'abschnitte'}
  >
    {#each sections.items as item (item.id)}
      <a href="#{item.id}" aria-current={item.id === sections.activeId ? 'location' : undefined}>{item.label}</a>
    {/each}
  </nav>
{/if}

<style>
  .trigger {
    flex: none;
    max-width: 21rem;
    margin-left: auto;
    padding-right: 0;
  }

  .trigger__label {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  @media (max-width: 63.99rem) {
    .trigger {
      display: none;
    }
  }
</style>
