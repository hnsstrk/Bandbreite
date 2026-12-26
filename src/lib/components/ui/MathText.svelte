<script lang="ts">
  /**
   * Klartext mit Formelzeichen: „P_r“ erscheint als P mit tiefgestelltem r.
   * Für Texte mit Inline-HTML gibt es `subscriptHtml`, für `aria-label`
   * `spokenSubscripts` (beide in `utils/subscript`).
   */
  import { splitSubscripts } from '$lib/utils/subscript';

  interface Props {
    text: string;
  }

  let { text }: Props = $props();
</script>

{#each splitSubscripts(text) as part, i (i)}{part.text}{#if part.sub}<sub>{part.sub}</sub>{/if}{/each}
