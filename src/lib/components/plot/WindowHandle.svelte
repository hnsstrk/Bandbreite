<script lang="ts">
  /**
   * Griff des Ausschnitts über einer Übersicht: Rahmen, Ziehfläche und, mit `openTo`,
   * die trapezförmige Öffnung zur Detailachse. `Overview` bringt ihn schon mit; einzeln
   * nur für eine eigene Übersicht.
   *
   * Ziehen oder Klicken verschiebt, Pfeiltasten auch; Plus und Minus zoomen.
   */
  import { centerWindow, zoomWindow, type Domain } from './domainWindow';
  import { shortFrequencyRange } from './format';
  import { getPlotContext } from './frame.svelte';
  import type { PlotScale } from './ticks';

  interface Props {
    /** Skala über den ganzen Bereich */
    scale: PlotScale;
    window: Domain;
    /** Oberkante und Unterkante des Rahmens in px */
    top: number;
    bottom: number;
    /** y, bei dem der Ausschnitt die volle Breite erreicht */
    openTo?: number;
    range?: (from: number, to: number) => string;
    onchange?: (window: Domain) => void;
  }

  let {
    scale,
    window = $bindable(),
    top,
    bottom,
    openTo,
    range = (from, to) => shortFrequencyRange(from, to, 3),
    onchange
  }: Props = $props();

  const SHIFT_STEP = 10 ** 0.1;
  const ZOOM_STEP = 1.25;
  /** Abstand der Grundlinie über der unteren Kante; dort ist die Öffnung am breitesten. */
  const CAPTION_LIFT = 9;

  const plot = getPlotContext();
  const frame = $derived(plot.frame);
  const full = $derived(scale.domain() as Domain);
  const x0 = $derived(scale(window[0]));
  const x1 = $derived(scale(window[1]));
  const caption = $derived(range(window[0], window[1]));

  let dragging = $state(false);

  function apply(next: Domain) {
    window = next;
    onchange?.(next);
  }

  function handlePointer(event: PointerEvent & { currentTarget: SVGRectElement }) {
    if (event.type === 'pointerdown') {
      dragging = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (!dragging) return;
    const box = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (box) apply(centerWindow(window, scale.invert(event.clientX - box.left), full));
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    const center = Math.sqrt(window[0] * window[1]);
    const moves: Record<string, () => Domain> = {
      ArrowLeft: () => centerWindow(window, center / SHIFT_STEP, full),
      ArrowRight: () => centerWindow(window, center * SHIFT_STEP, full),
      '+': () => zoomWindow(window, 1 / ZOOM_STEP, full),
      '-': () => zoomWindow(window, ZOOM_STEP, full)
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    apply(move());
  }
</script>

{#if openTo !== undefined}
  <path d="M{x0} {bottom}L{x1} {bottom}L{frame.right} {openTo}L{frame.left} {openTo}Z" class="funnel" />
  <text x={(frame.left + frame.right) / 2} y={openTo - CAPTION_LIFT} text-anchor="middle" class="caption"
    >{caption}</text
  >
{/if}
<rect
  x={frame.left}
  y={top}
  width={frame.right - frame.left}
  height={bottom - top}
  class="area"
  role="presentation"
  onpointerdown={handlePointer}
  onpointermove={handlePointer}
  onpointerup={() => (dragging = false)}
  onpointercancel={() => (dragging = false)}
/>
<rect
  x={x0}
  y={top}
  width={Math.max(2, x1 - x0)}
  height={bottom - top}
  class="window"
  role="slider"
  tabindex="0"
  aria-label="Ausschnitt verschieben"
  aria-valuemin={Math.log10(full[0])}
  aria-valuemax={Math.log10(full[1])}
  aria-valuenow={Math.log10(window[0] * window[1]) / 2}
  aria-valuetext={caption}
  onkeydown={handleWindowKeydown}
/>

<style>
  .funnel {
    fill: var(--color-elevated);
    stroke: var(--color-ink);
  }

  .caption {
    font-size: 13px;
    font-weight: 600;
    fill: var(--color-ink);
  }

  .area {
    fill: transparent;
    cursor: ew-resize;
    touch-action: pan-y;
  }

  .window {
    fill: none;
    stroke: var(--color-ink);
    pointer-events: none;
  }
</style>
