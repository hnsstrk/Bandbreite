<script lang="ts">
  /**
   * Spektrum des Modulationslabors über der Ablage vom Träger. Digitale
   * Verfahren: Leistungsdichte in dB mit Nullstellen im Abstand der Symbolrate.
   * AM, FM und PM: Linien im Abstand der Nachrichtenfrequenz. Grau das Rauschen.
   */
  import { scaleLinear } from 'd3-scale';
  import {
    Axis,
    Dimension,
    INITIAL_WIDTH,
    Marks,
    Plot,
    SERIES,
    Series,
    plotFrame,
    shortFrequency,
    shortNumber
  } from '$lib/components/plot';
  import {
    SPECTRUM_FLOOR_DB,
    spectrumLines,
    type ModulationKind,
    type WaveformParams
  } from '$lib/utils/modulationMath';
  import { isDigital, labBandwidthHz, noiseLineAmplitude, symbolDensityDb, type LabKind } from './ModulationLabModel';

  interface Props {
    kind: LabKind;
    params: WaveformParams;
    snrDb: number;
  }

  /** Darunter ist zwischen den Linien nur Platz für den Namen (px). */
  const DETAIL_WIDTH = 400;

  let { kind, params, snrDb }: Props = $props();

  const KHZ = 1000;
  const HEIGHT = 340;
  const SAMPLES = 481;
  /** Sichtbare Nullstellen je Seite */
  const LOBES = 3;
  /** Oberes Ende der Pegelachse in dB: Platz für die Trägerlinie der ASK */
  const TOP_DB = 5;
  /** Ab dieser Höhe in px passt das Wort „Rauschen" in den grauen Streifen. */
  const NOISE_LABEL_ROOM = 18;

  const digital = $derived(isDigital(kind));
  const bandwidthHz = $derived(labBandwidthHz(kind, params));
  const reachHz = $derived(
    digital
      ? (kind === 'fsk' ? params.deviationHz : 0) + LOBES * params.messageHz
      : Math.max(bandwidthHz * 0.75, 2 * params.messageHz)
  );

  let width = $state(INITIAL_WIDTH / 2);
  const frame = $derived(plotFrame(width, { height: HEIGHT, left: 44, right: 14, bottom: 74 }));
  const x = $derived(scaleLinear([-reachHz / KHZ, reachHz / KHZ], [frame.left, frame.right]));
  const y = $derived(scaleLinear(digital ? [SPECTRUM_FLOOR_DB, TOP_DB] : [0, 1.05], [frame.bottom, frame.top]));

  const density = $derived(
    digital
      ? [
          {
            id: 'density',
            color: SERIES[0],
            points: Array.from({ length: SAMPLES }, (_, k) => {
              const offset = -reachHz + (2 * reachHz * k) / (SAMPLES - 1);
              return { x: offset / KHZ, y: symbolDensityDb(kind, offset, params) };
            })
          }
        ]
      : []
  );
  const lines = $derived(
    digital ? [] : spectrumLines(kind as ModulationKind, params).filter((line) => Math.abs(line.offsetHz) < reachHz)
  );
  const noiseTop = $derived(
    y(digital ? Math.max(-snrDb, SPECTRUM_FLOOR_DB) : Math.min(1, noiseLineAmplitude(kind, snrDb, params)))
  );

  const marks = $derived.by(() => {
    if (kind === 'ask') return [{ id: 'carrier', x: x(0), y: y(0), text: 'Träger', color: SERIES[0] }];
    if (kind !== 'am') return [];
    return [
      { id: 'carrier', x: x(0), y: y(1), text: 'Träger', color: SERIES[0] },
      {
        id: 'sideband',
        x: x(params.messageHz / KHZ),
        y: y(params.amDepth / 2),
        text: 'Seitenband',
        detail: frame.right - frame.left < DETAIL_WIDTH ? undefined : `m/2 = ${shortNumber(params.amDepth / 2)}`,
        color: SERIES[0]
      }
    ];
  });
  /** Beschriftete Ablagen: digital die Nullstellen, sonst runde Werte */
  const values = $derived(
    digital && kind !== 'fsk'
      ? Array.from({ length: 2 * LOBES + 1 }, (_, k) => ((k - LOBES) * params.messageHz) / KHZ)
      : undefined
  );
</script>

<Plot {frame} bind:width>
  <Axis
    scale={y}
    side="left"
    format={(v) => shortNumber(v)}
    title={digital ? 'Spektrum: Leistungsdichte in dB' : 'Spektrum: Amplitude der Linien'}
  />
  <rect
    x={frame.left}
    y={noiseTop}
    width={frame.right - frame.left}
    height={Math.max(0, frame.bottom - noiseTop)}
    class="noise"
  />
  <Axis
    scale={x}
    side="bottom"
    format={(v) => shortNumber(v)}
    title="Ablage vom Träger in kHz"
    grid={digital}
    {values}
  />
  <Series {x} {y} lines={density} />
  {#if kind === 'ask'}<line x1={x(0)} x2={x(0)} y1={y(0)} y2={frame.bottom} class="line" />{/if}
  {#each lines as line (line.offsetHz)}
    {@const at = x(line.offsetHz / KHZ)}
    <line x1={at} x2={at} y1={frame.bottom} y2={y(line.amplitude)} class="line" />
    <circle cx={at} cy={y(line.amplitude)} r="3" class="tip" />
  {/each}
  {#if frame.bottom - noiseTop > NOISE_LABEL_ROOM}
    <text x={frame.left + 6} y={frame.bottom - 6} class="noise-name">Rauschen</text>
  {/if}
  <Dimension
    from={x(-bandwidthHz / 2 / KHZ)}
    to={x(bandwidthHz / 2 / KHZ)}
    at={frame.bottom + 64}
    label="B = {shortFrequency(bandwidthHz)}"
  />
  <Marks items={marks} />
</Plot>

<style>
  .noise {
    fill: var(--color-rest);
    fill-opacity: 0.22;
  }

  .noise-name {
    stroke: var(--color-surface);
    stroke-width: 3;
    paint-order: stroke;
  }

  .line {
    stroke: var(--color-series-1);
    stroke-width: 2;
  }

  .tip {
    fill: var(--color-series-1);
  }
</style>
