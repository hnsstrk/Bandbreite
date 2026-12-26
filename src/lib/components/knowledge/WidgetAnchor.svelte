<script lang="ts">
  /**
   * Sprungziel eines Widgets, das in einer Kapitelseite direkt im Markup steht:
   * Anker für `?w=<id>` und Kennung für „Link zum Widget kopieren" im Rahmen.
   * Kapiteldaten brauchen ihn nicht, dort übernimmt das `ArticleBlock`.
   */
  import { untrack, type Snippet } from 'svelte';
  import { widgetAnchorId } from '$lib/data/widgets';
  import type { MarkupWidgetId } from '$lib/content/types';
  import { setWidgetId } from './widgetContext';

  interface Props {
    id: MarkupWidgetId;
    children: Snippet;
  }

  let { id, children }: Props = $props();

  untrack(() => setWidgetId(id));
</script>

<div id={widgetAnchorId(id)} data-widget={id} tabindex="-1">
  {@render children()}
</div>

<style>
  div {
    min-width: 0;
    scroll-margin-top: 6rem;
  }
</style>
