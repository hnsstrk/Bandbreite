<script lang="ts">
  /**
   * Bandöffnungen im Tagesgang: Belegungsplan der acht Kurzwellenbänder über
   * 24 Stunden, darunter MUF und LUF mit derselben Zeitachse. Die Rechnung steht
   * in AmateurBandOpeningsModel.ts, die Abschnitte in bandOpeningRuns.ts.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import {
    Axis,
    Cursor,
    INITIAL_WIDTH,
    Plot,
    REST,
    SERIES,
    Series,
    plotFrame,
    shortNumber
  } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { formatFixed, formatNumber, formatPercentage } from '$lib/utils/formatting';
  import { REFERENCE_SOLAR_FLUX } from '$lib/utils/criticalFrequencyF2';
  import { absorptionIndex, mufMHz, SUNRISE_HOUR, SUNSET_HOUR } from './IonosphereDayNightModel';
  import {
    bandOpenings,
    dayCurve,
    lufMHz,
    owfMHz,
    peakMufMHz,
    BAND_OPENING_LIMITS,
    OPENING_BANDS,
    STATUS_LABEL
  } from './AmateurBandOpeningsModel';
  import { openHours, statusRuns } from './bandOpeningRuns';
  import { clockLabel } from './dayNightFormat';

  /** Stützstellen der Tageskurve */
  const SAMPLES = 145;
  const ROW = 28;
  const BAR = 18;
  const CURVE_HEIGHT = 200;
  const GAP = 44;
  const TOP = 34;
  const rowsBottom = TOP + OPENING_BANDS.length * ROW;
  const uid = $props.id();

  let hourOfDay = $state<number>(BAND_OPENING_LIMITS.hourOfDay.default);
  let distanceKm = $state<number>(BAND_OPENING_LIMITS.distanceKm.default);
  let width = $state(INITIAL_WIDTH);

  const openings = $derived(bandOpenings(hourOfDay, distanceKm));
  const muf = $derived(mufMHz(hourOfDay, distanceKm));
  const owf = $derived(owfMHz(hourOfDay, distanceKm));
  const luf = $derived(lufMHz(hourOfDay, distanceKm));
  const openCount = $derived(openings.filter((band) => band.status === 'offen').length);

  const frame = $derived(
    plotFrame(width, { height: rowsBottom + GAP + CURVE_HEIGHT + 50, top: TOP, bottom: 50, left: 52, right: 56 })
  );
  const x = $derived(scaleLinear([0, 24], [frame.left, frame.right]));
  const y = $derived(scaleLinear([0, Math.max(32, peakMufMHz(distanceKm) * 1.08)], [frame.bottom, rowsBottom + GAP]));
  /** Höchstes Band oben, wie auf der Frequenzachse darunter */
  const rows = $derived(
    [...OPENING_BANDS].reverse().map((band, i) => {
      const runs = statusRuns(band, distanceKm);
      return { id: band.id, name: band.nameDE.replace('-Band', ''), y: TOP + i * ROW, runs, hours: openHours(runs) };
    })
  );
  const lines = $derived.by(() => {
    const curve = dayCurve(distanceKm, SAMPLES);
    return [
      {
        id: 'muf',
        label: 'MUF',
        color: SERIES[0],
        points: curve.map((p) => ({ x: p.hourOfDay, y: p.mufMHz }))
      },
      { id: 'luf', label: 'LUF', color: REST, points: curve.map((p) => ({ x: p.hourOfDay, y: p.lufMHz })) }
    ];
  });
  const mhz = (value: number) => `${formatFixed(value, 1)} MHz`;
</script>

<WidgetFrame
  title="Bandöffnungen im Tagesgang"
  description="Belegungsplan der acht Kurzwellenbänder von 80 bis 10 Metern über 24 Stunden: gefüllt, solange ein Band offen ist, schraffiert, solange die D-Schicht es dämpft, sonst leer. Darunter die höchste und die niedrigste nutzbare Frequenz mit derselben Zeitachse."
  stacked
  interactive
  footnote="Gilt im Jahresmittel für Süddeutschland bei F10,7 = {REFERENCE_SOLAR_FLUX}. MUF nach dem Sekantengesetz bei 300 km Reflexionshöhe mit kritischer Frequenz nach ITU-R P.1239, LUF nach ITU-R P.533-14."
>
  <p class="key">
    <span><i class="open"></i>offen</span>
    <span><i class="damped"></i>durch die D-Schicht gedämpft</span>
    <span><i></i>geschlossen, über der MUF</span>
  </p>
  <Plot {frame} bind:width>
    <defs>
      <pattern id="{uid}-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="6" class="hatch" />
      </pattern>
    </defs>
    {#each [[0, SUNRISE_HOUR], [SUNSET_HOUR, 24]] as [from, to] (from)}
      <rect
        x={x(from)}
        y={rowsBottom + GAP}
        width={x(to) - x(from)}
        height={frame.bottom - rowsBottom - GAP}
        class="night"
      />
      <text x={x((from + to) / 2)} y={rowsBottom + GAP - 8} text-anchor="middle">Nacht</text>
    {/each}
    <text x={frame.width} y={TOP - 14} text-anchor="end">offen</text>
    {#each rows as row (row.id)}
      <text x={frame.left - 10} y={row.y + BAR / 2 + 4} text-anchor="end" class="strong">{row.name}</text>
      {#each row.runs as run (run.from)}
        {#if run.status !== 'geschlossen'}
          <rect
            x={x(run.from)}
            y={row.y}
            width={x(run.to) - x(run.from)}
            height={BAR}
            class={run.status}
            fill={run.status === 'gedaempft' ? `url(#${uid}-hatch)` : undefined}
          />
        {/if}
      {/each}
      <line x1={frame.left} x2={frame.right} y1={row.y + BAR + 0.5} y2={row.y + BAR + 0.5} class="base" />
      <text x={frame.width} y={row.y + BAR / 2 + 4} text-anchor="end">{shortNumber(row.hours, 2)} h</text>
    {/each}

    <Axis scale={y} side="left" title="" format={shortNumber} />
    <text x="0" y={rowsBottom + GAP - 8} class="strong">MHz</text>
    <Axis
      scale={x}
      side="bottom"
      title="Ortszeit"
      values={[0, 6, 12, 18, 24]}
      format={(h) => `${h} Uhr`}
      grid={false}
    />
    <Series {x} {y} {lines} />
    <Cursor scale={x} bind:value={hourOfDay} label="Ortszeit" format={clockLabel} snap={(h) => Math.round(h * 4) / 4} />
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Zustand der Kurzwellenbänder um {clockLabel(hourOfDay)} bei {formatNumber(distanceKm, 0)} km</caption>
      <thead><tr><th>Band</th><th>Bandmitte</th><th>Zustand</th><th>Anteil an der MUF</th></tr></thead>
      <tbody>
        {#each openings as band (band.id)}
          <tr>
            <td>{band.nameDE}</td>
            <td>{mhz(band.centerMHz)}</td>
            <td>{STATUS_LABEL[band.status]}</td>
            <td>{formatPercentage(band.mufRatio * 100, 0)}</td>
          </tr>
        {/each}
        <tr><th>MUF</th><td colspan="3">{mhz(muf)}</td></tr>
        <tr><th>FOT</th><td colspan="3">{mhz(owf)}</td></tr>
        <tr><th>Untere Schranke (LUF)</th><td colspan="3">{mhz(luf)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Ortszeit"
      bind:value={hourOfDay}
      min={BAND_OPENING_LIMITS.hourOfDay.min}
      max={BAND_OPENING_LIMITS.hourOfDay.max}
      step={0.25}
      format={clockLabel}
      unitSymbol="Uhr"
    />
    <Slider
      label="Sprungdistanz"
      bind:value={distanceKm}
      min={BAND_OPENING_LIMITS.distanceKm.min}
      max={BAND_OPENING_LIMITS.distanceKm.max}
      step={100}
      format={(v) => `${formatNumber(v, 0)} km`}
      unitSymbol="km"
      hint="Flacher Einfallswinkel: je größer der Sprung, desto höher die MUF."
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="MUF über {formatNumber(distanceKm, 0)} km"
      value={mhz(muf)}
      hint="FOT {mhz(owf)} — darüber wird es unzuverlässig"
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Offene Bänder"
      value="{formatNumber(openCount, 0)} von 8"
      hint="um {clockLabel(hourOfDay)}"
      copyable={false}
    />
    <ResultCard
      label="D-Schicht-Absorption"
      value={formatPercentage(absorptionIndex(hourOfDay) * 100, 0)}
      hint="dämpft bis {mhz(luf)}"
      copyable={false}
    />
  {/snippet}

  {#snippet note()}
    <Callout tone="info" title="Warum 80 m am Tag schweigt">
      Die D-Schicht entsteht nur unter Sonneneinstrahlung und dämpft umgekehrt zum Quadrat der Frequenz — die unteren
      Bänder trifft es deshalb am härtesten. Nach Sonnenuntergang verschwindet sie binnen einer Stunde, und dieselbe
      Station, die mittags nur 300 km weit kam, arbeitet nachts über den Atlantik. Nach oben setzt die F2-Schicht die
      Grenze: Oberhalb der MUF durchstößt die Welle die Schicht und kommt nicht zurück.
    </Callout>
    <Callout tone="warning" title="Richtwerte, keine Vorhersage">
      Gerechnet ist ein Jahresmittel für Süddeutschland bei einem Sonnenfluss F10,7 von {REFERENCE_SOLAR_FLUX}. Im
      Maximum des elfjährigen Zyklus liegt die MUF deutlich höher, im Minimum darunter; Jahreszeit, Störungen des
      Erdmagnetfelds und sporadische E-Schichten kommen hinzu. Verlässlich ist nur der Blick auf die Baken und die
      Empfangsberichte der Digimodes.
    </Callout>
  {/snippet}
</WidgetFrame>

<style>
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1rem;
    margin: 0 0 0.5rem;
    font-size: var(--font-size-xs);
    color: var(--color-ink-muted);
  }

  .key span {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
  }

  .key i {
    width: 1.5rem;
    height: 0.75rem;
    border-bottom: 1px solid var(--color-line-strong);
  }

  .key .open {
    background: var(--color-sky-wave);
  }

  .key .damped {
    background: repeating-linear-gradient(-45deg, var(--color-ink-subtle) 0 1px, transparent 1px 5px);
  }

  .offen {
    fill: var(--color-sky-wave);
  }

  .hatch {
    stroke: var(--color-ink-subtle);
    stroke-width: 2;
  }

  .base {
    stroke: var(--color-line-subtle);
  }

  .night {
    fill: var(--color-elevated);
  }

  text {
    font-size: 12px;
    fill: var(--color-ink-muted);
  }

  .strong {
    font-weight: 600;
    fill: var(--color-ink);
  }
</style>
