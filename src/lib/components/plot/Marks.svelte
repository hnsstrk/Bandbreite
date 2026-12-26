<script lang="ts" module>
  import type { LabelItem } from './labels';
  import Label from './Label.svelte';

  export interface Mark extends LabelItem {
    /** Füllfarbe des Punktes; Vorgabe Grau */
    color?: string;
    /** Hohler Punkt: zweite Art desselben Wertes */
    hollow?: boolean;
  }
</script>

<script lang="ts">
  /**
   * Punkte mit Namen. Namen stehen nie übereinander und nie auf einem Punkt;
   * was keinen Platz hat, zählt `onhidden` — dann den Satz „… n ohne Namen" unter
   * das Diagramm setzen. `r: 0` zeigt nur den Namen.
   */
  import { getPlotContext } from './frame.svelte';
  import { labelWidth, placeLabels, type Box, type LabelSide } from './labels';

  interface Props {
    /** Punkte in Pixeln (Skalen selbst anwenden) */
    items: readonly Mark[];
    /** Zusätzliche Hindernisse; Kurven und Arbeitspunkt melden sich selbst an */
    obstacles?: readonly Box[];
    sides?: readonly LabelSide[];
    /** Längste Führungslinie in px; 0 = keine */
    leader?: number;
    /** Gewählter Punkt */
    active?: string;
    /** Macht die Punkte anklickbar */
    onselect?: (id: string) => void;
    onhidden?: (count: number) => void;
  }

  let { items, obstacles, sides, leader, active, onselect, onhidden }: Props = $props();

  const DEFAULT_RADIUS = 4;
  const HIT_RADIUS = 12;
  const DETAIL_GAP = 6;

  const plot = getPlotContext();
  const labels = $derived.by(() => {
    const { left, top, width, bottom } = plot.frame;
    // Der Ring um den gewählten Punkt braucht Platz vor dem Namen.
    const spaced = items.map((item) => (item.id === active ? { ...item, r: (item.r ?? DEFAULT_RADIUS) + 4 } : item));
    return placeLabels(spaced, {
      bounds: { x0: left, y0: top, x1: width, y1: bottom },
      obstacles,
      curves: plot.curves,
      sides,
      leader
    });
  });

  $effect(() => onhidden?.(labels.hidden.length));

  function handleMarkKeydown(event: KeyboardEvent, id: string) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onselect?.(id);
  }
</script>

{#snippet dot(item: Mark, r: number)}
  {@const color = item.color ?? 'var(--color-rest)'}
  <circle
    cx={item.x}
    cy={item.y}
    {r}
    fill={item.hollow ? 'var(--color-surface)' : color}
    stroke={item.hollow ? color : 'var(--color-surface)'}
    stroke-width={item.hollow ? 2 : 1}
  />
  {#if active === item.id}<circle cx={item.x} cy={item.y} r={r + 3} class="ring" />{/if}
{/snippet}

{#each labels.placed as { id, leader: tip } (id)}
  {#if tip}<line x1={tip.x1} y1={tip.y1} x2={tip.x2} y2={tip.y2} />{/if}
{/each}
{#each items as item (item.id)}
  {@const r = item.r ?? DEFAULT_RADIUS}
  {#if onselect}
    <g
      role="button"
      tabindex="0"
      aria-label={item.detail ? `${item.text}, ${item.detail}` : item.text}
      aria-pressed={active === item.id}
      onclick={() => onselect(item.id)}
      onkeydown={(event) => handleMarkKeydown(event, item.id)}
    >
      <circle cx={item.x} cy={item.y} r={Math.max(HIT_RADIUS, r)} class="hit" />
      {@render dot(item, r)}
    </g>
  {:else if r > 0}
    {@render dot(item, r)}
  {/if}
{/each}
{#each labels.placed as label (label.id)}
  <text x={label.x} y={label.y} class="name" class:active={active === label.id}><Label text={label.text} /></text>
  {#if label.detail}
    <text x={label.x + labelWidth(label.text) + DETAIL_GAP} y={label.y}><Label text={label.detail} /></text>
  {/if}
{/each}

<style>
  line {
    stroke: var(--color-line-strong);
  }

  .name {
    font-weight: 500;
    fill: var(--color-ink);
  }

  .name.active {
    fill: var(--color-brand);
  }

  .hit {
    fill: transparent;
  }

  .ring {
    fill: none;
    stroke: var(--color-brand);
    stroke-width: 2;
  }

  g[role='button'] {
    cursor: pointer;
  }
</style>
