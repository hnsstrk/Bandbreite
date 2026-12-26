<script lang="ts">
  /**
   * Diagramm des Spektrums: oben das Ganze mit verschiebbarem Ausschnitt, darunter der
   * Ausschnitt mit den Bandeinteilungen und Diensten. Klicken, Ziehen und Pfeiltasten im
   * Ausschnitt setzen die Frequenz; ein Klick wählt außerdem das Band unter dem Zeiger.
   */
  import { scaleLog } from 'd3-scale';
  import {
    BandRow,
    Cursor,
    FrequencyAxis,
    INITIAL_WIDTH,
    LaneRow,
    Plot,
    Tooltip,
    WindowHandle,
    laneLayout,
    measureText,
    plotFrame,
    shortFrequency,
    shortLength
  } from '$lib/components/plot';
  import { snapToDigits } from '$lib/components/plot/pointerValue';
  import { visibleLightGradientStops } from '$lib/components/spectrumBands';
  import { VISIBLE_LIGHT } from '$lib/data/spectrum';
  import { frequencyToWavelength } from '$lib/utils/calculations';
  import { SPEED_OF_LIGHT_EXACT } from '$lib/utils/constants';
  import { figureRows, hintFor, hitAt, type Hit } from './figureLayout';
  import PropagationRow from './PropagationRow.svelte';
  import SpectrumStrip from './SpectrumStrip.svelte';
  import { FULL_DOMAIN, LIGHT_ID, OVERLAP_ID, SERVICES, type BandChoice } from './spectrumData';
  import type { SpectrumView } from './spectrumView.svelte';
  import { stripLayout } from './stripLayout';

  interface Props {
    frequencyHz: number;
    view: SpectrumView;
    onchoose?: (choice: BandChoice) => void;
  }

  let { frequencyHz = $bindable(), view, onchoose }: Props = $props();

  /** Öffnung des Ausschnitts und Platz für die Wellenlängen darunter */
  const FUNNEL = { wide: 38, compact: 46 };
  const AXIS_HEAD = 27;
  const AXIS_FOOT = 32;
  const WINDOW_LIFT = 4;
  const LANES = { wide: 7, compact: 5 };
  /** Größter Zeigerweg eines Klicks in px; alles darüber ist Ziehen */
  const CLICK_SLOP = 4;
  const lightStops = visibleLightGradientStops([VISIBLE_LIGHT.minHz, VISIBLE_LIGHT.maxHz], SPEED_OF_LIGHT_EXACT);

  const uid = $props.id();
  let width = $state(INITIAL_WIDTH);
  let pointer = $state.raw<{ x: number; y: number } | null>(null);
  let pressed: { x: number; y: number } | null = null;

  const base = $derived(plotFrame(width, { left: width < 700 ? 58 : 92, right: width < 700 ? 8 : 16 }));
  const size = $derived(base.compact ? 'compact' : 'wide');
  $effect(() => {
    view.plotWidth = base.right - base.left;
  });

  const full = $derived(scaleLog(FULL_DOMAIN, [base.left, base.right]));
  const x = $derived(scaleLog(view.shown, [base.left, base.right]));
  const strip = $derived(stripLayout(base.compact));
  const openTo = $derived(strip.bottom + FUNNEL[size]);

  const services = $derived(laneLayout(view.rows.service ? SERVICES : [], x, LANES[size]));
  const figure = $derived(figureRows(openTo + AXIS_HEAD, view.shown, view.rows, base.compact, services.height));
  const frame = $derived({
    ...base,
    top: openTo + AXIS_HEAD,
    bottom: figure.bottom,
    height: figure.bottom + AXIS_FOOT
  });

  const flag = (hz: number) => `${shortFrequency(hz, 4)} · ${shortLength(frequencyToWavelength(hz))}`;

  function findHit(point: { x: number; y: number }): Hit | null {
    return hitAt(point, x.invert(point.x), figure, services, SERVICES, (name) => measureText(name, 12, 600));
  }

  /** Ohne Band unter dem Zeiger nennt der Hinweis nur die Frequenz; neben der Marke steht sie schon. */
  const hint = $derived.by(() => {
    if (!pointer) return null;
    const hit = findHit(pointer);
    return hit || Math.abs(pointer.x - x(frequencyHz)) > CLICK_SLOP ? hintFor(hit, x.invert(pointer.x)) : null;
  });

  function fillOf(id: string): string | undefined {
    if (id === LIGHT_ID) return `url(#${uid}-licht)`;
    return id === OVERLAP_ID ? `url(#${uid}-beide)` : undefined;
  }

  function handlePress(event: PointerEvent) {
    pressed = { x: event.clientX, y: event.clientY };
  }

  function handleFigureClick(event: MouseEvent & { currentTarget: SVGSVGElement }) {
    if (!pressed || Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > CLICK_SLOP) return;
    const box = event.currentTarget.getBoundingClientRect();
    const point = { x: event.clientX - box.left, y: event.clientY - box.top };
    const hit = point.x >= frame.left && point.x <= frame.right ? findHit(point) : null;
    if (!hit) return;
    const { band } = hit;
    // Ein schmaler Balken oder sein Name liegt neben der Frequenz unter dem Zeiger.
    if (hit.service && (frequencyHz < band.from || frequencyHz > band.to)) {
      frequencyHz = snapToDigits(Math.sqrt(band.from * band.to));
    }
    onchoose?.({ system: band.system, id: band.id });
  }
</script>

<div class="ui-plot-surface">
  <Plot
    {frame}
    bind:width
    onhover={(point) => (pointer = point)}
    onpointerdowncapture={handlePress}
    onclick={handleFigureClick}
  >
    <defs>
      <linearGradient id="{uid}-licht">
        {#each lightStops as stop (stop.offset)}<stop offset={stop.offset} stop-color={stop.color} />{/each}
      </linearGradient>
      <pattern id="{uid}-beide" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="6" height="6" class="weave" />
        <rect width="2" height="6" class="thread" />
      </pattern>
    </defs>

    <SpectrumStrip scale={full} layout={strip} active={frequencyHz} cuts={[full(view.shown[0]), full(view.shown[1])]} />
    <WindowHandle
      scale={full}
      bind:window={() => view.shown, (next) => view.moveTo(next)}
      top={strip.top - WINDOW_LIFT}
      bottom={strip.bottom}
      {openTo}
    />

    <FrequencyAxis scale={x} wavelength />
    {#each figure.rows as row (row.system)}
      <BandRow
        bands={row.system === 'radiation' ? row.bands.map((band) => ({ ...band, fill: fillOf(band.id) })) : row.bands}
        scale={x}
        y={row.y}
        height={row.height}
        label={row.label}
        active={frequencyHz}
      />
    {/each}
    {#if figure.propagationY !== undefined}
      <PropagationRow scale={x} y={figure.propagationY} active={frequencyHz} />
    {/if}
    {#if services.bars.length > 0}
      <LaneRow layout={services} y={figure.servicesY} label="Dienste" active={frequencyHz} />
    {/if}
    <Cursor scale={x} bind:value={frequencyHz} label="Frequenz" format={flag} top={frame.top} />
    {#if pointer && hint}<Tooltip {...pointer} guide title={hint.title} lines={hint.lines} />{/if}
  </Plot>
</div>

<p class="help">
  Klicken oder Ziehen im Ausschnitt setzt die Frequenz. In der Übersicht verschiebt es den Ausschnitt. Pfeiltasten
  verschieben die Frequenz fein, mit Umschalttaste grob. Blau ist das Band, in dem die Frequenz liegt.
  {#if services.unlabelled.length > 0}
    {services.unlabelled.length} von {services.bars.length + services.dropped.length} Diensten zeigen ihren Namen erst beim
    Zeigen oder im engeren Ausschnitt.
  {/if}
</p>

<style>
  .weave {
    fill: var(--color-band);
  }

  .thread {
    fill: var(--color-line-strong);
  }

  .help {
    margin: 0.5rem 0 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }
</style>
