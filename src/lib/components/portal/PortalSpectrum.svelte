<script lang="ts">
  /**
   * Das ganze Spektrum als Streifen: Strahlungsarten, IEEE-Bänder, Frequenz und
   * Wellenlänge, dazu bekannte Funkanwendungen. Ein Klick öffnet die Stelle im Spektrum.
   */
  import { scaleLog } from 'd3-scale';
  import { goto } from '$app/navigation';
  import {
    INITIAL_WIDTH,
    Plot,
    measureText,
    plotFrame,
    shortFrequency,
    shortFrequencyRange,
    shortLength
  } from '$lib/components/plot';
  import { frequencyToWavelength } from '$lib/utils/calculations';
  import { valueAt } from '$lib/components/plot/pointerValue';
  import SpectrumStrip from '$lib/components/spectrum/SpectrumStrip.svelte';
  import { stripLayout } from '$lib/components/spectrum/stripLayout';
  import {
    EXAMPLES,
    IEEE_ROW,
    ITU_ROW,
    MICROWAVES,
    REGIONS,
    STRIP_DOMAIN,
    bandHeading,
    placeExamples,
    spectrumHref
  } from './portalSpectrum';

  const EXAMPLE_ROW = 20;

  let width = $state(INITIAL_WIDTH);
  let hovered = $state<number | null>(null);

  const compact = $derived(width < 700);
  const left = $derived(compact ? 34 : 92);
  const right = $derived(compact ? 4 : 8);
  const scale = $derived(
    scaleLog()
      .domain(STRIP_DOMAIN)
      .range([left, width - right])
  );
  const examples = $derived(
    placeExamples(EXAMPLES, scale, (text) => measureText(text, 12, 500), [left, width - right], compact ? 2 : 3)
  );
  const exampleRows = $derived(Math.max(0, ...examples.map((example) => example.row + 1)));
  const strip = $derived(stripLayout(compact));
  const examplesY = $derived(strip.bottom + 7);
  const height = $derived(examplesY + exampleRows * EXAMPLE_ROW);
  const frame = $derived(plotFrame(width, { height, top: strip.top, bottom: height - strip.axisY, left, right }));

  const reading = $derived.by(() => {
    if (hovered === null) return '';
    const hz = hovered;
    const within = (band: { from: number; to: number }) => hz >= band.from && hz < band.to;
    const kind = within(MICROWAVES) ? MICROWAVES : REGIONS.find(within);
    const band = IEEE_ROW.find(within) ?? ITU_ROW.find(within);
    return [shortFrequency(hz), shortLength(frequencyToWavelength(hz)), kind?.name, band && bandHeading(band)]
      .filter(Boolean)
      .join(' · ');
  });

  function handleHover(point: { x: number } | null) {
    hovered = point && valueAt(scale, point.x);
  }

  function handleStripClick(event: MouseEvent & { currentTarget: SVGRectElement }) {
    const box = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (box) goto(spectrumHref(valueAt(scale, event.clientX - box.left)));
  }
</script>

<section class="strip" aria-labelledby="das-ganze-spektrum">
  <div class="strip__head">
    <h2 id="das-ganze-spektrum">Das ganze Spektrum</h2>
    <span class="strip__reading" aria-hidden="true">{reading}</span>
    <a href="/spektrum/">Spektrum öffnen</a>
  </div>

  <Plot
    {frame}
    bind:width
    onhover={handleHover}
    role="group"
    aria-label="Elektromagnetisches Spektrum von 3 Hz bis 30 ZHz mit Strahlungsarten, IEEE-Bändern und Beispielen"
  >
    <SpectrumStrip {scale} layout={strip} />

    {#if hovered !== null}
      <line x1={scale(hovered)} x2={scale(hovered)} y1={strip.top} y2={strip.axisY} class="cursor-edge" />
      <line x1={scale(hovered)} x2={scale(hovered)} y1={strip.top} y2={strip.axisY} class="cursor" />
    {/if}
    <!-- Nur für die Maus; per Tastatur führen die Beispiele und „Spektrum öffnen“ dorthin. -->
    <rect
      x={left}
      y={strip.top}
      width={frame.right - left}
      height={strip.axisY - strip.top}
      class="area"
      role="presentation"
      onclick={handleStripClick}
    />

    {#if !compact}<text x={0} y={examplesY + 15} class="head">Beispiele</text>{/if}
    {#each examples as example (example.name)}
      {@const y = examplesY + example.row * EXAMPLE_ROW}
      <a href={spectrumHref(example.hz)} aria-label="{example.name}, {shortFrequency(example.hz)}, im Spektrum zeigen">
        <rect
          x={Math.min(example.at - 6, example.textX - 2)}
          {y}
          width={example.textWidth + 16}
          height={EXAMPLE_ROW}
          class="hit"
        />
        <rect x={example.at - 3} y={y + 7} width={6} height={6} class="mark" />
        <text x={example.textX} y={y + 15}>{example.name}</text>
      </a>
    {/each}
  </Plot>

  <ul class="sr-only">
    {#each REGIONS as region (region.id)}
      <li>{region.name}: {shortFrequencyRange(region.from, region.to)}</li>
    {/each}
  </ul>
</section>

<style>
  .strip__head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.25rem 1.25rem;
    margin-bottom: 0.5rem;
    padding-top: 0.625rem;
    border-top: 1px solid var(--color-line-head);
  }

  h2 {
    margin: 0;
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    line-height: 1.3;
  }

  .strip__reading {
    flex: 1;
    font-size: var(--font-size-sm);
    font-variant-numeric: tabular-nums;
    color: var(--color-ink-muted);
  }

  .strip__head a {
    color: var(--color-brand);
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }

  .head {
    font-size: 13px;
    font-weight: 500;
    fill: var(--color-ink);
  }

  .cursor-edge {
    stroke: var(--color-surface);
    stroke-width: 4;
  }

  .cursor {
    stroke: var(--color-ink);
    stroke-width: 2;
  }

  .area,
  .hit {
    fill: transparent;
    cursor: pointer;
  }

  .mark {
    fill: var(--color-brand);
  }

  a text {
    font-weight: 500;
    fill: var(--color-ink);
  }

  a:hover text,
  a:focus-visible text {
    fill: var(--color-brand);
    text-decoration: underline;
  }

  @media (max-width: 43.74rem) {
    .strip__reading {
      visibility: hidden;
      height: 0;
    }
  }
</style>
