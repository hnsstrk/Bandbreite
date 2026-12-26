<script lang="ts">
  /**
   * Balken in Spuren mit Namen darin oder daneben. Das Ergebnis von `laneLayout()`
   * kommt vom Aufrufer, weil dessen `height` in die Höhe des Rahmens eingeht.
   */
  import { shortFrequencyRange } from './format';
  import { getPlotContext } from './frame.svelte';
  import { LANE_HEIGHT, type LaneLayout } from './lanes';
  import { measureText } from './measureText.svelte';

  interface Props {
    layout: LaneLayout;
    /** Oberkante in px */
    y: number;
    /** Reihenname in der linken Randspalte */
    label?: string;
    /** Balken, die diesen Wert enthalten, sind hervorgehoben */
    active?: number;
    range?: (from: number, to: number) => string;
  }

  let { layout, y, label, active, range = shortFrequencyRange }: Props = $props();

  const plot = getPlotContext();
  const uid = $props.id();
  plot.occupyNames(uid, () =>
    layout.bars.flatMap(({ item, lane, labelX }) => {
      if (labelX === undefined) return [];
      const top = y + lane * LANE_HEIGHT;
      return [{ x0: labelX, x1: labelX + measureText(item.name, 12, 600), y0: top, y1: top + LANE_HEIGHT - 3 }];
    })
  );
</script>

<g>
  {#if label}<text x={0} y={y + 13} class="head">{label}</text>{/if}
  {#each layout.bars as { item, lane, x0, x1, labelX, inside } (item.id)}
    {@const top = y + lane * LANE_HEIGHT}
    {@const current = active !== undefined && active >= item.from && active <= item.to}
    <g class:current class:inside>
      <title>{item.name}: {item.detail ?? range(item.from, item.to)}</title>
      <rect x={x0} y={inside ? top : top + 4} width={x1 - x0} height={inside ? LANE_HEIGHT - 3 : 9} />
      {#if labelX !== undefined}<text x={labelX} y={top + 13}>{item.name}</text>{/if}
    </g>
  {/each}
</g>

<style>
  .head {
    font-size: 13px;
    font-weight: 500;
    fill: var(--color-ink);
  }

  rect {
    fill: var(--color-rest);
  }

  .inside rect {
    fill: var(--color-band);
  }

  .current rect {
    fill: var(--color-brand);
  }

  .current text {
    font-weight: 600;
    fill: var(--color-ink);
  }

  .current.inside rect {
    fill: var(--color-brand-soft);
  }

  .current.inside text {
    fill: var(--color-brand-ink);
  }
</style>
