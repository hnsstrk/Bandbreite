<script lang="ts">
  /**
   * Zeichenfläche eines Diagramms: misst die Breite und zeichnet ein SVG, in dem
   * eine Einheit ein CSS-Pixel ist. Die Bausteine darin kennen die Fläche.
   *
   * Der Aufrufer bindet `width` und rechnet daraus mit `plotFrame()` den Rahmen
   * und die Skalen; siehe README.
   */
  import { onMount, type Snippet } from 'svelte';
  import type { SVGAttributes } from 'svelte/elements';
  import { enableTextMeasurement } from './measureText.svelte';
  import { setPlotContext, updateViewportHeight, type PlotFrame } from './frame.svelte';

  interface Props extends Omit<SVGAttributes<SVGSVGElement>, 'width' | 'height' | 'children'> {
    frame: PlotFrame;
    /** Gemessene Breite in px */
    width?: number;
    /** Zeiger über der Zeichenfläche in Pixeln, `null` beim Verlassen */
    onhover?: (point: { x: number; y: number } | null) => void;
    children: Snippet;
  }

  let { frame, width = $bindable(0), onhover, children, class: klass = '', ...rest }: Props = $props();

  setPlotContext(() => frame);

  let host: HTMLDivElement;

  onMount(() => {
    enableTextMeasurement();
    updateViewportHeight();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const measured = Math.floor(entry.contentRect.width);
      if (measured > 0) width = measured;
    });
    observer.observe(host);
    return () => observer.disconnect();
  });

  function handlePointerMove(event: PointerEvent) {
    const box = host.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const within = x >= frame.left && x <= frame.right && y >= frame.top && y <= frame.bottom;
    onhover?.(within ? { x, y } : null);
  }
</script>

<svelte:window onresize={updateViewportHeight} />

<div bind:this={host} class="ui-plot {klass}" style:height="{frame.height}px">
  <svg
    width={frame.width}
    height={frame.height}
    onpointermove={onhover && handlePointerMove}
    onpointerdown={onhover && handlePointerMove}
    onpointerleave={onhover && (() => onhover(null))}
    {...rest}
  >
    {@render children()}
  </svg>
</div>

<style>
  .ui-plot {
    width: 100%;
    min-width: 0;
    overflow: hidden;
  }

  /* Vererbte Vorgabe für jeden Text im Diagramm: 12 px, grau */
  svg {
    display: block;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    fill: var(--color-ink-muted);
  }
</style>
