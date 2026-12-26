<script lang="ts">
  /**
   * Beschriftung in einer Szene: 12 px mit Rand in Flächenfarbe, damit Linien sie
   * nicht stören. Mit `text` erscheinen Formelzeichen wie „t_R" tiefgestellt.
   */
  import type { Snippet } from 'svelte';
  import Label from '$lib/components/plot/Label.svelte';

  interface Props {
    x: number;
    y: number;
    anchor?: 'start' | 'middle' | 'end';
    /** `title` 13 px kräftig, `strong` 12 px kräftig, `plain` 12 px, `quiet` 12 px grau */
    tone?: 'title' | 'strong' | 'plain' | 'quiet';
    text?: string;
    children?: Snippet;
  }

  let { x, y, anchor = 'start', tone = 'plain', text, children }: Props = $props();
</script>

<text {x} {y} text-anchor={anchor} class={tone}
  >{#if text !== undefined}<Label {text} />{:else}{@render children?.()}{/if}</text
>

<style>
  text {
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 3;
    stroke-linejoin: round;
    paint-order: stroke;
    pointer-events: none;
    white-space: pre;
  }

  .title {
    font-size: 13px;
    font-weight: 600;
  }

  .strong {
    font-weight: 600;
  }

  .quiet {
    fill: var(--color-ink-muted);
  }
</style>
