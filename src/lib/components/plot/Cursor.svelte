<script lang="ts">
  /**
   * Arbeitspunkt: orange Linie mit Wertfahne unter der Achse. Folgt Maus und
   * Finger auf der ganzen Zeichenfläche und den Pfeiltasten (mit Umschalt weit).
   *
   * Der Rahmen (`ChartFrame`, `WidgetFrame`) braucht dafür `interactive`. Mit
   * `readonly` zeigt die Linie nur an.
   */
  import { clamp } from '$lib/utils/handlers';
  import { getPlotContext } from './frame.svelte';
  import Label from './Label.svelte';
  import { lineAround } from './labels';
  import { measureText } from './measureText.svelte';
  import { snapToDigits, valueAfterKey, valueAt, type Snap } from './pointerValue';
  import type { PlotScale } from './ticks';

  interface Props {
    /** Waagerechte Skala */
    scale: PlotScale;
    value: number;
    /** Name der Größe für Screenreader, z. B. „Entfernung" */
    label: string;
    /** Text der Fahne */
    format: (value: number) => string;
    /** Rundung beim Ziehen; Vorgabe drei gültige Ziffern */
    snap?: Snap;
    /** Oberes Ende der Linie in px; Vorgabe Oberkante der Zeichenfläche */
    top?: number;
    readonly?: boolean;
    onchange?: (value: number) => void;
  }

  let {
    scale,
    value = $bindable(),
    label,
    format,
    snap = snapToDigits,
    top,
    readonly = false,
    onchange
  }: Props = $props();

  const FLAG_HEIGHT = 22;
  const FLAG_GAP = 5;
  const FLAG_PADDING = 7;

  const plot = getPlotContext();
  const frame = $derived(plot.frame);
  const at = $derived(scale(value));
  const visible = $derived(at >= frame.left - 0.5 && at <= frame.right + 0.5);
  const y0 = $derived(top ?? frame.top);
  const text = $derived(format(value));
  const flagWidth = $derived(measureText(text, 13, 600) + 2 * FLAG_PADDING);
  /** Am linken Rand rückt die Fahne nach rechts: Daneben steht der Achsentitel. */
  const flagX = $derived(clamp(at - flagWidth / 2, frame.left - 4, frame.width - flagWidth));
  const flagY = $derived(frame.bottom + FLAG_GAP);

  /** Linie mit Lücken dort, wo ein Name steht */
  const path = $derived(lineAround(at, y0, flagY, plot.names));

  const uid = $props.id();
  plot.occupy(uid, () => (visible ? [{ x0: at - 2, x1: at + 2, y0, y1: flagY }] : []));
  plot.trackCursor(uid, () => (visible ? at : undefined));
  $effect(() => {
    plot.flag = visible ? { x0: flagX, x1: flagX + flagWidth } : null;
    return () => (plot.flag = null);
  });

  let dragging = $state(false);

  function apply(next: number) {
    if (next === value) return;
    value = next;
    onchange?.(next);
  }

  function handlePointer(event: PointerEvent & { currentTarget: SVGRectElement }) {
    if (event.type === 'pointerdown') {
      dragging = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (!dragging) return;
    const box = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (box) apply(valueAt(scale, event.clientX - box.left, snap));
  }

  function handleCursorKeydown(event: KeyboardEvent) {
    const next = valueAfterKey(scale, value, event, snap);
    if (next === null) return;
    event.preventDefault();
    apply(next);
  }
</script>

{#snippet drawing()}
  <path d={path} class="edge" />
  <path d={path} class="line" />
  <rect x={flagX - 2} y={flagY} width={flagWidth + 4} height={FLAG_HEIGHT} class="back" />
  <rect x={flagX} y={flagY} width={flagWidth} height={FLAG_HEIGHT} class="flag" />
  <text x={flagX + flagWidth / 2} y={flagY + 15.5} text-anchor="middle"><Label {text} /></text>
{/snippet}

{#if readonly}
  {#if visible}<g aria-hidden="true">{@render drawing()}</g>{/if}
{:else}
  <rect
    x={frame.left}
    y={y0}
    width={frame.right - frame.left}
    height={frame.height - y0}
    class="area"
    role="presentation"
    onpointerdown={handlePointer}
    onpointermove={handlePointer}
    onpointerup={() => (dragging = false)}
    onpointercancel={() => (dragging = false)}
  />
  {#if visible}
    <g
      class="handle"
      role="slider"
      tabindex="0"
      aria-label={label}
      aria-valuemin={Math.min(...scale.domain())}
      aria-valuemax={Math.max(...scale.domain())}
      aria-valuenow={value}
      aria-valuetext={text}
      onkeydown={handleCursorKeydown}
    >
      {@render drawing()}
    </g>
  {/if}
{/if}

<style>
  .area {
    fill: transparent;
    cursor: ew-resize;
    touch-action: pan-y;
  }

  /* Die Fläche darunter nimmt den Zeiger an; Tastatur und Fokus bleiben hier. */
  .handle,
  g[aria-hidden] {
    pointer-events: none;
  }

  .edge {
    stroke: var(--color-surface);
    stroke-width: 5;
  }

  .line {
    stroke: var(--color-marker);
    stroke-width: 2;
  }

  .back {
    fill: var(--color-surface);
  }

  .flag {
    fill: var(--color-marker);
  }

  text {
    font-size: 13px;
    font-weight: 600;
    fill: var(--color-marker-on);
  }
</style>
