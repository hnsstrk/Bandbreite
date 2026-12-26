<script lang="ts">
  /**
   * Das ganze Spektrum als Streifen, im `Plot` zu zeichnen: Wellenlängen, Strahlungsarten
   * mit den Mikrowellen als Klammer, IEEE-Bänder und Frequenzen. Auf Startseite, Spektrum
   * und Frequenzrechner derselbe.
   */
  import {
    BandRow,
    FrequencyAxis,
    freeSpans,
    getPlotContext,
    measureText,
    type Band,
    type PlotScale
  } from '$lib/components/plot';
  import { visibleLightGradientStops } from '$lib/components/spectrumBands';
  import { VISIBLE_LIGHT } from '$lib/data/spectrum';
  import { SPEED_OF_LIGHT_EXACT } from '$lib/utils/constants';
  import { IEEE_ROW, LIGHT_ID, MICROWAVES, OVERLAP_ID, REGIONS, bandHeading } from './spectrumData';
  import { ROW_GAP, placeRegionNames, type StripLayout } from './stripLayout';

  interface Props {
    /** Skala über das ganze Spektrum */
    scale: PlotScale;
    layout: StripLayout;
    /** Eingestellte Frequenz: Marke und blaue Zellen */
    active?: number;
    /** Senkrechte Linien in px, denen Namen und Werte ausweichen */
    cuts?: readonly number[];
  }

  let { scale, layout, active, cuts = [] }: Props = $props();

  const NAME_SIZE = 13;
  const PADDING = 6;
  const LINE_GAP = 4;
  const LIGHT_NAMES = ['Sichtbares Licht 380–780 nm', 'Licht 380–780 nm', 'Licht'];
  const lightStops = visibleLightGradientStops([VISIBLE_LIGHT.minHz, VISIBLE_LIGHT.maxHz], SPEED_OF_LIGHT_EXACT);

  const uid = $props.id();
  const plot = getPlotContext();
  const compact = $derived(plot.frame.compact);
  const middle = $derived(layout.top + layout.regionHeight / 2 + 5);
  /** Die Einteilung nach IEEE Std 521 reicht nur von 3 MHz bis 300 GHz. */
  const NO_BAND = ['unter 3 MHz keine IEEE-Bänder', 'erst ab 3 MHz'];
  const firstBand = $derived(scale(IEEE_ROW[0].from));
  const isActive = (band: Band) => active !== undefined && active >= band.from && active < band.to;
  const centerOf = (band: Band) => scale(Math.sqrt(band.from * band.to));

  /** Erste freie Stelle für einen Namen in seiner Zelle */
  function nameStart(name: string, from: number, to: number, current: boolean): number | undefined {
    const lines = current && active !== undefined ? [...cuts, scale(active)] : cuts;
    const need = measureText(name, NAME_SIZE, 600) + PADDING + 2;
    const span = freeSpans(from, to, lines, LINE_GAP).find(([a, b]) => b - a >= need);
    return span && span[0] + PADDING;
  }

  const cells = $derived(
    REGIONS.map((region) => {
      const x = scale(region.from);
      const width = Math.max(1, scale(region.to) - x - ROW_GAP);
      const current = isActive(region);
      const own = region.id === LIGHT_ID || region.id === OVERLAP_ID;
      const textX = own ? undefined : nameStart(region.name, x, x + width, current);
      // Unter „Radiowellen" steht die Klammer der Mikrowellen.
      const textY = region.id === REGIONS[0].id ? layout.top + 18 : middle;
      return { region, x, width, current, textX, textY };
    })
  );

  const bracket = $derived.by(() => {
    const x0 = scale(MICROWAVES.from) + 0.5;
    const x1 = scale(MICROWAVES.to) - 3.5;
    const current = isActive(MICROWAVES);
    return { x0, x1, current, textX: compact ? undefined : nameStart(MICROWAVES.name, x0 + 2, x1, current) };
  });

  const activeBand = $derived(IEEE_ROW.find(isActive));
  const noBand = $derived.by(() => {
    const lines = active === undefined ? cuts : [...cuts, scale(active)];
    for (const text of NO_BAND) {
      const need = measureText(text) + 2 * PADDING;
      const span = freeSpans(plot.frame.left, firstBand, lines, LINE_GAP).findLast(([a, b]) => b - a >= need);
      if (span) return { text, x: span[1] - PADDING };
    }
    return undefined;
  });

  /** Eng fehlt die IEEE-Reihe; der Name des Bands steht dann neben der Marke, rechts oder links. */
  function bandBesideMarker(place: (names: { name: string; at: number }[]) => unknown[]) {
    if (!activeBand || active === undefined) return [];
    const name = bandHeading(activeBand);
    const shift = LINE_GAP + 2 + measureText(name) / 2;
    const sides = [scale(active) + shift, scale(active) - shift].map((at) => ({ name, at }));
    return sides.filter((side) => place([side]).length > 0).slice(0, 1);
  }

  /** Namen unter dem Streifen: eng die wichtigsten, sonst nur Licht und Überlappung. */
  const below = $derived.by(() => {
    const bounds = [
      compact ? plot.frame.left : scale(IEEE_ROW[IEEE_ROW.length - 1].to) + 10,
      plot.frame.width
    ] as const;
    const lines = active === undefined ? cuts : [...cuts, scale(active)];
    const place = (names: { name: string; at: number }[]) =>
      placeRegionNames(names, (text) => measureText(text), bounds, lines);
    const entry = (id: string) => centerOf(REGIONS.find((region) => region.id === id)!);
    if (compact) {
      const missing = cells
        .filter(({ region, textX }) => textX === undefined && region.id !== LIGHT_ID && region.id !== OVERLAP_ID)
        .reverse()
        .map(({ region }) => ({ name: region.name, at: centerOf(region) }));
      return place([
        ...bandBesideMarker(place),
        { name: MICROWAVES.name, at: centerOf(MICROWAVES) },
        { name: 'Licht', at: entry(LIGHT_ID) },
        ...missing
      ]);
    }
    const overlap = { name: 'Röntgen oder Gamma', at: entry(OVERLAP_ID) };
    for (const name of LIGHT_NAMES) {
      const placed = place([{ name, at: entry(LIGHT_ID) }, overlap]);
      if (placed.some((label) => label.name === name)) return placed;
    }
    return place([overlap]);
  });
  const leaders = $derived(
    compact
      ? []
      : below.map(({ name }) =>
          centerOf(REGIONS.find(({ id }) => id === (name.includes('Licht') ? LIGHT_ID : OVERLAP_ID))!)
        )
  );
</script>

<defs>
  <linearGradient id="{uid}-licht">
    {#each lightStops as stop (stop.offset)}<stop offset={stop.offset} stop-color={stop.color} />{/each}
  </linearGradient>
  <pattern id="{uid}-beide" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="6" height="6" class="region" />
    <rect width="2" height="6" class="stripe" />
  </pattern>
</defs>

<text x={0} y={middle} class="head" class:compact>{compact ? 'EM' : 'Strahlung'}</text>
{#each cells as { region, x, width, current, textX, textY } (region.id)}
  <g class:current>
    <rect
      {x}
      y={layout.top}
      {width}
      height={layout.regionHeight}
      class="region"
      style:fill={region.id === LIGHT_ID
        ? `url(#${uid}-licht)`
        : region.id === OVERLAP_ID && !current
          ? `url(#${uid}-beide)`
          : undefined}
    />
    {#if textX !== undefined}<text x={textX} y={textY} class="name">{region.name}</text>{/if}
  </g>
{/each}

<g class:current={isActive(REGIONS[0])}>
  <path
    d="M{bracket.x0} {layout.top + layout.regionHeight - 13.5}v8H{bracket.x1}v-8"
    class="bracket"
    class:strong={bracket.current}
  />
  {#if bracket.textX !== undefined}
    <text x={bracket.textX} y={layout.top + layout.regionHeight - 12} class="name part">{MICROWAVES.name}</text>
  {/if}
</g>

{#if !compact}
  <BandRow
    bands={IEEE_ROW.map(({ id, name, from, to }) => ({ id, name, from, to }))}
    {scale}
    y={layout.bandY}
    height={layout.bandHeight}
    label="IEEE-Band"
    {active}
    overview
    {cuts}
  />
  {#if noBand}<text x={noBand.x} y={layout.bandY + 16} class="none">{noBand.text}</text>{/if}
{/if}
{#each leaders as x (x)}
  <line x1={x} x2={x} y1={layout.bandY - ROW_GAP} y2={layout.bandY + 5} class="leader" />
{/each}
{#each below as { name, x } (name)}<text {x} y={layout.bandY + (compact ? 12 : 18)}>{name}</text>{/each}

<FrequencyAxis {scale} wavelength grid={false} at={{ top: layout.top, bottom: layout.axisY }} {cuts} />

{#if active !== undefined}
  {@const x = scale(active)}
  <!-- Die Marke läuft hinter der IEEE-Reihe durch, damit das blaue Band seinen Namen behält. -->
  {@const line =
    compact || !activeBand
      ? `M${x} ${layout.top}V${layout.axisY + (compact ? 0 : 7)}`
      : `M${x} ${layout.top}V${layout.bandY - ROW_GAP}M${x} ${layout.bandY + layout.bandHeight}V${layout.axisY + 7}`}
  <path d={line} class="edge" />
  <path d={line} class="marker" />
  <path d="M{x - 5} {layout.top - 6}h10l-5 7z" class="tip" />
{/if}

<style>
  .head {
    font-size: 13px;
    font-weight: 500;
    fill: var(--color-ink);
  }

  .head.compact {
    font-size: 12px;
  }

  .none {
    text-anchor: end;
    fill: var(--color-ink-muted);
  }

  .region {
    fill: var(--color-lead);
  }

  .stripe {
    fill: var(--color-axis);
  }

  .name {
    font-size: 13px;
    font-weight: 600;
    fill: var(--color-on-lead);
  }

  .name.part {
    font-weight: 500;
  }

  .bracket {
    fill: none;
    stroke: var(--color-on-lead);
  }

  .bracket.strong {
    stroke-width: 2;
  }

  .current .region {
    fill: var(--color-brand);
  }

  .current .name {
    fill: var(--color-brand-on);
  }

  .current .bracket {
    stroke: var(--color-brand-on);
  }

  .leader {
    stroke: var(--color-axis);
  }

  .edge {
    stroke: var(--color-surface);
    stroke-width: 5;
  }

  .marker {
    stroke: var(--color-marker);
    stroke-width: 2;
  }

  .tip {
    fill: var(--color-marker);
    stroke: var(--color-surface);
  }
</style>
