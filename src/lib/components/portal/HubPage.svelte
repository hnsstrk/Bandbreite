<script lang="ts">
  /**
   * Übersicht eines Bereichs oder Kapitels: Titel, ein Satz, Einstiegsliste.
   * Name, Beschreibung und Liste stammen aus dem Navigationsbaum.
   */
  import type { Snippet } from 'svelte';
  import { findNode, getHubChildren } from '$lib/data/navigation';
  import PageHero from '$lib/components/ui/PageHero.svelte';
  import RelatedTopics from '$lib/components/ui/RelatedTopics.svelte';
  import HubList from './HubList.svelte';

  interface Props {
    href: string;
    /** Weitere Abschnitte zwischen Liste und Verweisen. */
    children?: Snippet;
  }

  let { href, children }: Props = $props();

  const hub = $derived(findNode(href));
</script>

<PageHero title={hub?.label ?? ''} lead={hub?.description} />
<HubList items={getHubChildren(href)} label="Seiten in {hub?.label ?? ''}" />
{@render children?.()}
<RelatedTopics {href} />
