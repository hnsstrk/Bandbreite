<script lang="ts">
  /**
   * UKW-Multiplex: oben das Basisband (Summensignal, Pilotton, Differenzsignal,
   * RDS), unten zwei Sender in zwei Rasterabständen mit der belegten Bandbreite
   * nach Carson. Rechnung in FmMultiplexModel.ts.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import {
    Axis,
    INITIAL_WIDTH,
    Plot,
    SERIES,
    Threshold,
    measureText,
    plotFrame,
    shortNumber
  } from '$lib/components/plot';
  import MathText from '$lib/components/ui/MathText.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { formatFrequency, formatNumber } from '$lib/utils/formatting';
  import { FM_CHANNEL_RASTER_HZ, FM_PILOT_TONE_HZ, RDS_SUBCARRIER_HZ } from '$lib/data/broadcast';
  import SceneLabel from './SceneLabel.svelte';
  import {
    componentsForMode,
    computeFmMultiplex,
    neighbourOverlapHz,
    FM_DEVIATION_LIMITS,
    MPX_AXIS_MAX_HZ,
    MPX_MODES,
    NEIGHBOUR_SPACINGS_HZ,
    STEREO_SUBCARRIER_HZ
  } from './FmMultiplexModel';

  const KHZ = 1000;
  /** Höhe der Blöcke als Anteil der Fläche; sie unterscheidet nur, sie misst nichts. */
  const BLOCK_HEIGHT: Record<string, number> = { summe: 1, pilot: 0.45, differenz: 0.7, rds: 0.45 };
  const BLOCK_COLOR: Record<string, string> = {
    summe: SERIES[0],
    pilot: 'var(--color-ink)',
    differenz: SERIES[1],
    rds: SERIES[2]
  };
  const BASEBAND_TICKS = [0, 15, 19, 23, 38, 53, 57];
  const RF_TICKS = [-100, 0, 100, 200, 300, 400, 500];
  const RF_DOMAIN = [-160, 560];
  const ROW_HEIGHT = 84;
  const STATION_HEIGHT = 30;
  /** So viel Platz braucht „Sender 1" rechts vom Träger in px. */
  const NAME_WIDTH = 60;

  let deviationHz = $state<number>(FM_DEVIATION_LIMITS.default);
  let modeId = $state('stereo-rds');

  const result = $derived(computeFmMultiplex(deviationHz, modeId));
  const parts = $derived(componentsForMode(result.mode));
  const options = MPX_MODES.map((mode) => ({ value: mode.id, label: mode.label }));
  const kHz = (hz: number) => formatNumber(hz / KHZ, hz % KHZ === 0 ? 0 : 1);

  const fullWidth = (id: string) => computeFmMultiplex(FM_DEVIATION_LIMITS.max, id).bandwidthHz;

  let baseWidth = $state(INITIAL_WIDTH);
  const base = $derived(plotFrame(baseWidth, { height: 212, top: 46, left: 8, right: 14, bottom: 50 }));
  const bx = $derived(scaleLinear([0, MPX_AXIS_MAX_HZ / KHZ], [base.left, base.right]));
  /** Schmal passen die langen Namen nicht nebeneinander. */
  const SHORT_NAMES: Record<string, string> = { summe: 'Summe L+R', pilot: 'Pilot', differenz: 'Differenz L−R' };
  const partName = (part: { id: string; label: string }) => (base.compact && SHORT_NAMES[part.id]) || part.label;
  /** Mitte des Namens über seinem Block; er endet vor der gestrichelten Linie bei f_max. */
  const nameX = (center: number, text: string) =>
    Math.min(center, bx(result.maxBasebandHz / KHZ) - 4 - measureText(text, 12, 600) / 2);

  let rfWidth = $state(INITIAL_WIDTH);
  const rf = $derived(
    plotFrame(rfWidth, {
      height: 24 + NEIGHBOUR_SPACINGS_HZ.length * ROW_HEIGHT + 50,
      top: 24,
      left: 8,
      right: 8,
      bottom: 50
    })
  );
  const rx = $derived(scaleLinear(RF_DOMAIN, [rf.left, rf.right]));
  const half = $derived(result.bandwidthHz / 2 / KHZ);
  const rows = $derived(
    NEIGHBOUR_SPACINGS_HZ.map((spacingHz, index) => {
      const spacing = spacingHz / KHZ;
      const overlap = neighbourOverlapHz(result.bandwidthHz, spacingHz) / KHZ;
      return {
        spacing,
        overlap,
        y: rf.top + index * ROW_HEIGHT + 40,
        text:
          overlap > 0
            ? `${shortNumber(spacing)} kHz Abstand: überlappen auf ${shortNumber(overlap)} kHz`
            : `${shortNumber(spacing)} kHz Abstand: ${shortNumber(spacing - 2 * half)} kHz bleiben frei`
      };
    })
  );
</script>

<WidgetFrame
  title="UKW-Multiplex: vom Basisband zur Bandbreite"
  description="Oben das Basisbandsignal eines UKW-Senders mit Summensignal, Pilotton, Differenzsignal und RDS. Unten zwei gleich breite Sender: Im Abstand von einem Rasterplatz überlappen sie, im Abstand von vier Rasterplätzen bleibt eine Lücke."
  footnote="Bandbreite nach Carson; Blockhöhen schematisch. Pilotton {formatFrequency(
    FM_PILOT_TONE_HZ,
    0
  )}, Hilfsträger {formatFrequency(STEREO_SUBCARRIER_HZ, 0)}, RDS {formatFrequency(
    RDS_SUBCARRIER_HZ,
    0
  )} — ITU-R BS.450 und IEC 62106."
>
  <Plot frame={base} bind:width={baseWidth}>
    <text x="0" y="14" class="title">Basisband: was der Sender auf den Träger moduliert</text>
    <Axis
      scale={bx}
      side="bottom"
      format={(v) => shortNumber(v)}
      values={BASEBAND_TICKS}
      title="Frequenz in kHz"
      grid={false}
    />
    <Threshold
      scale={bx}
      axis="x"
      value={result.maxBasebandHz / KHZ}
      label="f_max = {kHz(result.maxBasebandHz)} kHz"
      flip={result.maxBasebandHz > MPX_AXIS_MAX_HZ / 2}
    />
    {#each parts as part (part.id)}
      {@const top = base.bottom - (base.bottom - base.top - 22) * BLOCK_HEIGHT[part.id]}
      {@const x0 = bx(part.minHz / KHZ)}
      {@const x1 = bx(part.maxHz / KHZ)}
      {#if part.kind === 'line'}
        <line x1={x0} x2={x0} y1={base.bottom} y2={top} stroke={BLOCK_COLOR[part.id]} stroke-width="2.5" />
      {:else}
        <rect x={x0} y={top} width={x1 - x0} height={base.bottom - top} fill={BLOCK_COLOR[part.id]} class="part" />
      {/if}
      <SceneLabel
        x={nameX((x0 + x1) / 2, partName(part))}
        y={top - 7}
        anchor="middle"
        tone="strong"
        text={partName(part)}
      />
    {/each}
  </Plot>

  <Plot frame={rf} bind:width={rfWidth}>
    <text x="0" y="14" class="title">Hochfrequenz: zwei gleich breite Sender nebeneinander</text>
    <Axis
      scale={rx}
      side="bottom"
      format={(v) => shortNumber(v)}
      values={RF_TICKS}
      title="Ablage vom ersten Sender in kHz"
    />
    {#each rows as row (row.spacing)}
      {#each [0, row.spacing] as center, index (index)}
        <rect
          x={rx(center - half)}
          y={row.y}
          width={rx(center + half) - rx(center - half)}
          height={STATION_HEIGHT}
          class="station station--{index}"
        />
      {/each}
      {#if row.overlap > 0}
        <rect
          x={rx(row.spacing - half)}
          y={row.y}
          width={rx(half) - rx(row.spacing - half)}
          height={STATION_HEIGHT}
          class="overlap"
        />
      {/if}
      {#each [0, row.spacing] as center (center)}
        <line x1={rx(center)} x2={rx(center)} y1={row.y} y2={row.y + STATION_HEIGHT} class="carrier" />
      {/each}
      {#if row.overlap === 0 && rx(half) - rx(0) > NAME_WIDTH}
        {#each [0, row.spacing] as center, index (index)}
          <text x={rx(center) + 6} y={row.y + STATION_HEIGHT / 2 + 4} class="name">Sender {index + 1}</text>
        {/each}
      {/if}
      <SceneLabel x={rf.left} y={row.y - 10} tone="strong" text={row.text} />
    {/each}
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Aktuelle Werte des UKW-Multiplexsignals</caption>
      <tbody>
        <tr><th>Betriebsart</th><td>{result.mode.label}</td></tr>
        <tr><th>Frequenzhub Δf</th><td>{formatFrequency(deviationHz, 0)}</td></tr>
        <tr
          ><th><MathText text="Höchste Basisbandfrequenz f_max" /></th><td
            >{formatFrequency(result.maxBasebandHz, 1)}</td
          ></tr
        >
        <tr><th>Belegte Bandbreite B</th><td>{formatFrequency(result.bandwidthHz, 1)}</td></tr>
        <tr><th>Modulationsindex</th><td>{formatNumber(result.modulationIndex, 2)}</td></tr>
        <tr><th>Rasterplätze zu {kHz(FM_CHANNEL_RASTER_HZ)} kHz</th><td>{formatNumber(result.rasterSlots, 2)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select label="Betriebsart" bind:value={modeId} {options} />
    <Slider
      label="Frequenzhub Δf"
      bind:value={deviationHz}
      min={FM_DEVIATION_LIMITS.min}
      max={FM_DEVIATION_LIMITS.max}
      step={1000}
      format={(v) => formatFrequency(v, 0)}
      unitSymbol="Hz"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Belegte Bandbreite B ≈ 2·(Δf + f_max)"
      value={formatFrequency(result.bandwidthHz, 1)}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Höchste Basisbandfrequenz f_max"
      value={formatFrequency(result.maxBasebandHz, 1)}
      hint="Modulationsindex {formatNumber(result.modulationIndex, 2)}"
      copyable={false}
    />
    <ResultCard
      label="Bedarf im Kanalraster"
      value="{formatNumber(result.rasterSlots, 1)} Rasterplätze"
      hint="Raster {kHz(FM_CHANNEL_RASTER_HZ)} kHz"
      copyable={false}
    />
  {/snippet}

  {#snippet note()}
    <Callout tone="info" title="Warum Nachbarkanäle am selben Ort frei bleiben">
      Bei vollem Hub von {kHz(FM_DEVIATION_LIMITS.max)} kHz belegt Mono {formatFrequency(fullWidth('mono'), 0)}, Stereo
      mit RDS {formatFrequency(fullWidth('stereo-rds'), 0)}. Beides ist breiter als ein Rasterplatz von {kHz(
        FM_CHANNEL_RASTER_HZ
      )} kHz. Sender am selben Standort halten deshalb mehrere Rasterplätze Abstand. Die Plätze dazwischen nutzen weit entfernte
      Sender.
    </Callout>
  {/snippet}
</WidgetFrame>

<style>
  .title {
    font-weight: 500;
    fill: var(--color-ink);
  }

  .part {
    fill-opacity: 0.8;
  }

  .station {
    fill: var(--color-step-1);
  }

  .station--1 {
    fill: var(--color-band);
    stroke: var(--color-rest);
  }

  .overlap {
    fill: var(--color-step-4);
  }

  .name {
    fill: var(--color-ink);
  }

  .carrier {
    stroke: var(--color-ink);
    stroke-width: 1.5;
  }
</style>
