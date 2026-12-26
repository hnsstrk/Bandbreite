<script lang="ts">
  /**
   * Diagramm der Funkanwendungen: waagerecht der belegte Frequenzbereich, senkrecht die
   * typische Leistung. Jeder Balken liegt genau auf seinem Wert; schmale liegen auf breiten.
   * Klick und Pfeiltasten wählen, auch unter den Balken, die andere verdecken.
   */
  import {
    Axis,
    BandRow,
    FrequencyAxis,
    INITIAL_WIDTH,
    Label,
    Plot,
    Tooltip,
    shortFrequencyRange,
    shortNumber,
    shortPower
  } from '$lib/components/plot';
  import { labelWidth } from '$lib/components/plot/labels';
  import { ITU_ROW } from '$lib/components/spectrum/spectrumData';
  import { wattToDbm } from '$lib/utils/conversions';
  import { ApplicationScene, BAND_HEIGHT, HEAD, RING } from './applicationScene.svelte';
  import { BAR_HEIGHT, HALO } from './applicationLayout';
  import { ENTRIES } from './applicationModel';
  import { REVIEW_TEXT, powerLines } from './applicationText';
  import type { ApplicationView } from './applicationView.svelte';
  import PowerShape from './PowerShape.svelte';

  interface Props {
    view: ApplicationView;
  }

  let { view }: Props = $props();

  const DETAIL_GAP = 6;
  const SPAN_TICK = 6;
  const STACK_NAMES = 3;

  let width = $state(INITIAL_WIDTH);
  let pointer = $state.raw<{ x: number; y: number } | null>(null);

  const scene = new ApplicationScene(
    () => view,
    () => width
  );
  const { selectedId } = $derived(view);
  const stack = $derived(pointer ? scene.entriesAt(pointer) : []);
  const pointed = $derived(stack.at(0));
  /** Was am selben Fleck liegt, nennt der Hinweis mit Namen, höchstens drei. */
  const alsoHere = $derived.by(() => {
    const others = stack.slice(1).map(({ shortName }) => shortName);
    if (others.length === 0) return [];
    const rest = others.length - STACK_NAMES;
    return [`Hier auch: ${others.slice(0, STACK_NAMES).join(', ')}${rest > 0 ? ` und ${rest} weitere` : ''}`];
  });

  $effect(() => {
    view.plotWidth = scene.base.right - scene.base.left;
  });

  function handlePlotClick(event: MouseEvent & { currentTarget: SVGSVGElement }) {
    const box = event.currentTarget.getBoundingClientRect();
    view.selectFrom(scene.entriesAt({ x: event.clientX - box.left, y: event.clientY - box.top }));
  }

  function handlePlotKeydown(event: KeyboardEvent) {
    const { key } = event;
    if (key === 'ArrowRight' || key === 'ArrowDown') view.step(1);
    else if (key === 'ArrowLeft' || key === 'ArrowUp') view.step(-1);
    else if (key === 'Escape') view.select(null);
    else return;
    event.preventDefault();
  }
</script>

{#snippet ring(x0: number, x1: number, middle: number)}
  <rect
    x={x0 - RING}
    y={middle - BAR_HEIGHT / 2 - RING}
    width={x1 - x0 + 2 * RING}
    height={BAR_HEIGHT + 2 * RING}
    class="ring"
  />
{/snippet}

<div class="ui-plot-surface">
  <Plot
    frame={scene.frame}
    bind:width
    role="application"
    tabindex={0}
    aria-label="Funkanwendungen nach Frequenz und typischer Leistung. Pfeiltasten wählen die nächste Anwendung. Alle Werte stehen in der Liste darunter."
    onhover={(point) => (pointer = point)}
    onclick={handlePlotClick}
    onkeydown={handlePlotKeydown}
    class={pointed ? 'has-target' : ''}
  >
    <FrequencyAxis scale={scene.x} wavelength />
    <BandRow bands={ITU_ROW} scale={scene.x} y={HEAD} height={BAND_HEIGHT} label="ITU" />
    <Axis scale={scene.y} side="left" format={shortPower} values={scene.powerMarks} />
    {#if !scene.base.compact}
      <Axis
        scale={scene.y}
        side="right"
        format={(watt) => `${shortNumber(wattToDbm(watt))} dBm`}
        values={scene.powerMarks}
        grid={false}
      />
    {/if}

    {#if scene.laneBars.length > 0}
      {@const { left, right, compact } = scene.base}
      <rect
        x={left}
        y={scene.bottom + 6}
        width={right - left}
        height={scene.laneBottom - scene.bottom - 6}
        class="ground"
      />
      {#if compact}
        <text x={left + 4} y={scene.bottom + 20} class="head">kein typischer Wert</text>
      {:else}
        <text x={0} y={scene.bottom + 20} class="head">kein typischer</text>
        <text x={0} y={scene.bottom + 36} class="head">Wert</text>
      {/if}
    {/if}
    {#each scene.laneBars as { entry, x0, x1, y, labelX } (entry.id)}
      <g class:faded={!view.matches(entry)}>
        {#if entry.id === selectedId}{@render ring(x0, x1, y)}{/if}
        <PowerShape x={x0} {y} width={x1 - x0} height={7} color={scene.colorOf(entry)} kind={null} />
        {#if labelX !== undefined}
          <text x={labelX} y={y + 4} class:strong={scene.isStrong(entry)}>{entry.shortName}</text>
        {/if}
      </g>
    {/each}

    {#each scene.labels as { entry, leader } (entry.id)}
      {#if leader}<line x1={leader.x1} y1={leader.y1} x2={leader.x2} y2={leader.y2} class="leader" />{/if}
    {/each}
    {#if scene.reach}
      {@const { x, from, to } = scene.reach}
      <path d="M{x} {from}V{to}M{x - SPAN_TICK} {to}h{2 * SPAN_TICK}" class="reach" />
    {/if}
    {#each scene.bars as { entry, x0, x1, y } (entry.id)}
      <g class:faded={!view.matches(entry)}>
        <rect
          x={x0 - HALO}
          y={y - BAR_HEIGHT / 2 - HALO}
          width={x1 - x0 + 2 * HALO}
          height={BAR_HEIGHT + 2 * HALO}
          class="halo"
        />
        {#if entry.id === selectedId}{@render ring(x0, x1, y)}{/if}
        <PowerShape
          x={x0}
          {y}
          width={x1 - x0}
          height={BAR_HEIGHT}
          color={scene.colorOf(entry)}
          kind={entry.typical?.kind ?? null}
          review={Boolean(entry.review)}
        />
      </g>
    {/each}
    {#each scene.labels as { entry, text, detail, x, y } (entry.id)}
      <text {x} {y} class="name" class:strong={scene.isStrong(entry)}><Label {text} /></text>
      {#if detail}<text x={x + labelWidth(text) + DETAIL_GAP} {y} class="name">{detail}</text>{/if}
    {/each}

    {#if pointer && pointed}
      <Tooltip
        {...pointer}
        title={pointed.name}
        lines={[
          shortFrequencyRange(pointed.from, pointed.to),
          ...powerLines(pointed),
          pointed.categoryName,
          ...(pointed.review ? [REVIEW_TEXT] : []),
          ...alsoHere
        ]}
      />
    {/if}
  </Plot>
</div>

<p class="caption">
  Gezeigt: {shortFrequencyRange(...view.shown, 3)}, {view.inPlot.length} von {ENTRIES.length} Anwendungen.
  {#if scene.nameless > 0}
    {scene.nameless}
    {scene.nameless === 1 ? 'zeigt ihren' : 'zeigen ihren'} Namen erst beim Zeigen oder im engeren Ausschnitt.
  {/if}
  {#if scene.covered > 0}
    {scene.covered === 1 ? 'Ein Balken liegt' : `${scene.covered} Balken liegen`} ganz unter anderen. Ein weiterer Klick auf
    dieselbe Stelle, die Pfeiltasten oder die Liste zeigen sie.
  {/if}
</p>

<style>
  .ui-plot-surface :global(.has-target svg) {
    cursor: pointer;
  }

  text {
    fill: var(--color-ink-muted);
  }

  .head {
    font-size: 13px;
    font-weight: 500;
    fill: var(--color-ink);
  }

  .name {
    stroke: var(--color-surface);
    stroke-width: 3px;
    stroke-linejoin: round;
    paint-order: stroke;
  }

  .strong {
    font-weight: 500;
    fill: var(--color-ink);
  }

  .ground {
    fill: var(--color-elevated);
  }

  .faded {
    opacity: 0.22;
  }

  .halo {
    fill: var(--color-surface);
  }

  .ring {
    fill: none;
    stroke: var(--color-brand);
    stroke-width: 2;
  }

  .reach {
    fill: none;
    stroke: var(--color-brand);
    stroke-width: 2;
  }

  .leader {
    stroke: var(--color-line-strong);
  }

  .caption {
    margin: 0.5rem 0 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }
</style>
