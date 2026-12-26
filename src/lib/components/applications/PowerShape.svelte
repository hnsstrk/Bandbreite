<script lang="ts">
  /**
   * Balken einer Funkanwendung. Gefüllt: abgestrahlt. Offen: am Sender. Schraffiert oder
   * gestrichelt: Wert wird geprüft. Dünner Rahmen: ohne Leistungsangabe.
   */
  import type { PowerClass } from './applicationModel';

  interface Props {
    x?: number;
    /** Mitte des Balkens */
    y: number;
    width: number;
    height: number;
    color: string;
    kind: PowerClass | null;
    review?: boolean;
  }

  let { x = 0, y, width, height, color, kind, review = false }: Props = $props();

  const uid = $props.id();
  const inset = $derived(kind === 'transmitter' ? 1 : kind === null || review ? 0.5 : 0);
  const fill = $derived(kind !== 'radiated' ? 'var(--color-surface)' : review ? `url(#${uid})` : color);
</script>

{#if kind === 'radiated' && review}
  <pattern id={uid} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="4" height="4" fill="var(--color-surface)" />
    <rect width="1.8" height="4" fill={color} />
  </pattern>
{/if}
<rect
  x={x + inset}
  y={y - height / 2 + inset}
  width={Math.max(1, width - 2 * inset)}
  height={height - 2 * inset}
  {fill}
  stroke={inset > 0 ? color : 'none'}
  stroke-width={2 * inset}
  stroke-dasharray={kind === 'transmitter' && review ? '3 2' : undefined}
/>
