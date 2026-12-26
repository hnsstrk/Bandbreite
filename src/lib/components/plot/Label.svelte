<script lang="ts">
  /** Inhalt eines SVG-`<text>`: Formelzeichen wie „P_r" erscheinen mit tiefgestelltem Index. */
  import { splitSubscripts } from '$lib/utils/subscript';

  interface Props {
    text: string;
  }

  let { text }: Props = $props();

  /** So weit rückt ein Index unter die Grundlinie, der Text danach wieder hoch. */
  const DROP = 3;
  const parts = $derived(splitSubscripts(text));
</script>

{#each parts as part, i (i)}<tspan dy={i > 0 && parts[i - 1].sub ? -DROP : 0}>{part.text}</tspan>{#if part.sub}<tspan
      dy={DROP}
      font-size="0.8em">{part.sub}</tspan
    >{/if}{/each}
