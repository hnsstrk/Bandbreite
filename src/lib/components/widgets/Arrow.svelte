<script lang="ts">
  /** Pfeil mit gefüllter Spitze in einer Szene; Punkte in px. */
  import { arrowPath, type Point } from './shapes';

  interface Props {
    from: Point;
    to: Point;
    color?: string;
    width?: number;
    /** Länge der Spitze in px */
    head?: number;
  }

  let { from, to, color = 'var(--color-ink)', width = 1, head = 9 }: Props = $props();

  const path = $derived(arrowPath(from, to, head));
</script>

<path d={path.shaft} fill="none" stroke={color} stroke-width={width} />
<path d={path.tip} fill={color} />
