<script lang="ts">
  /** Kleines Zeichen für Legende, Schalter und Liste, in derselben Form wie der Balken */
  import type { PowerClass } from './applicationModel';
  import PowerShape from './PowerShape.svelte';

  interface Props {
    kind: PowerClass;
    review?: boolean;
    color?: string;
  }

  let { kind, review = false, color = 'currentColor' }: Props = $props();
</script>

<svg width="18" height="8" aria-hidden="true">
  <PowerShape y={4} width={18} height={8} {color} {kind} {review} />
</svg>

<style>
  svg {
    display: inline-block;
    flex: none;
    vertical-align: baseline;
  }
</style>
