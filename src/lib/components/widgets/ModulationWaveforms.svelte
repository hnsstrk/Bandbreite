<script lang="ts">
  /**
   * Zeitverlauf des Modulationslabors: Nachricht bzw. Bits, die geänderte
   * Trägereigenschaft und das empfangene Signal übereinander, mit gemeinsamer
   * Zeitachse. Die orange Linie ist der Zeitpunkt, den auch die I/Q-Ebene zeigt.
   */
  import { scaleLinear } from 'd3-scale';
  import {
    Axis,
    Cursor,
    INITIAL_WIDTH,
    Plot,
    SERIES,
    plotFrame,
    shortNumber,
    type PlotScale
  } from '$lib/components/plot';
  import { clamp } from '$lib/utils/handlers';
  import { amEnvelope, type WaveformParams } from '$lib/utils/modulationMath';
  import { linePath, type Point } from './shapes';
  import { isDigital, labMessage, symbolBits, type LabKind, type LabWaveform } from './ModulationLabModel';

  interface Props {
    kind: LabKind;
    params: WaveformParams;
    wave: LabWaveform;
    durationS: number;
    /** Gewählter Zeitpunkt */
    timeS: number;
    width?: number;
  }

  let { kind, params, wave, durationS, timeS = $bindable(), width = $bindable(INITIAL_WIDTH) }: Props = $props();

  const TITLE_ROW = 20;
  const LANE_GAP = 10;
  const BIT_ROW = 24;
  const LANE = 62;
  const IQ_LANE = 40;
  const SIGNAL_LANE = 132;
  const LEFT = 44;
  const BOTTOM = 32;
  /** Halbe Höhe der Signalspur in Trägeramplituden */
  const AMPLITUDE = 1.6;
  /** Luft über dem größten Ausschlag einer Spur */
  const HEADROOM = 1.15;
  const MS = 1000;
  const KHZ = 1000;

  interface LaneLine {
    color: string;
    dashed?: boolean;
    thin?: boolean;
    values: number[];
  }

  interface Lane {
    id: string;
    title: string;
    height: number;
    limits: [number, number];
    ticks: number[];
    lines: LaneLine[];
  }

  const digital = $derived(isDigital(kind));
  const limit = $derived(kind === 'am' ? Math.max(AMPLITUDE, amEnvelope(params.amDepth, 1) + 0.1) : AMPLITUDE);
  const message = $derived(wave.timeS.map((t) => labMessage(kind, Math.min(t, durationS * (1 - 1e-9)), params)));

  /** Spur der Eigenschaft, die das Verfahren ändert: Frequenz, Phase oder I und Q */
  const properties = $derived.by((): Lane[] => {
    if (kind === 'am') return [];
    if (kind === 'fm' || kind === 'fsk' || kind === 'pm') {
      const center = kind === 'pm' ? 0 : params.carrierHz / KHZ;
      const swing = kind === 'pm' ? params.phaseDeviationRad : params.deviationHz / KHZ;
      const swinging: Lane = {
        id: 'property',
        height: LANE,
        title: kind === 'pm' ? 'Phase gegen den Träger in rad' : 'Augenblicksfrequenz in kHz',
        limits: [center - swing * HEADROOM, center + swing * HEADROOM],
        ticks: [center - swing, center, center + swing],
        lines: [{ color: SERIES[0], values: message.map((value) => center + swing * value) }]
      };
      return [swinging];
    }
    const parts = kind === 'ask' || kind === 'bpsk' ? (['i'] as const) : (['i', 'q'] as const);
    return parts.map((part, k) => ({
      id: part,
      title: `Anteil ${part.toUpperCase()}`,
      height: IQ_LANE,
      limits: [-AMPLITUDE, AMPLITUDE],
      ticks: [-1, 0, 1],
      lines: [{ color: SERIES[k], values: wave.clean.map((point) => point[part]) }]
    }));
  });

  const lanes = $derived.by((): Lane[] => {
    const signal: Lane = {
      id: 'signal',
      title: kind === 'am' ? 'Empfangenes Signal, gestrichelt die Hüllkurve' : 'Empfangenes Signal',
      height: SIGNAL_LANE,
      limits: [-limit, limit],
      ticks: [-1, 0, 1],
      lines: [{ color: SERIES[0], thin: true, values: wave.received }]
    };
    if (kind === 'am') {
      for (const sign of [1, -1]) {
        signal.lines.push({ color: 'var(--color-ink)', dashed: true, values: wave.clean.map((p) => sign * p.i) });
      }
    }
    const analog: Lane = {
      id: 'message',
      title: 'Nachricht',
      height: LANE,
      limits: [-HEADROOM, HEADROOM],
      ticks: [-1, 0, 1],
      lines: [{ color: 'var(--color-ink)', values: message }]
    };
    return [...(digital ? [] : [analog]), ...properties, signal];
  });

  /** Oberkante der ersten Spur: digital steht darüber die Zeile der Bits. */
  const firstLane = $derived(digital ? TITLE_ROW + BIT_ROW + LANE_GAP : 0);
  const height = $derived(
    firstLane + lanes.reduce((sum, lane) => sum + TITLE_ROW + lane.height, 0) + (lanes.length - 1) * LANE_GAP + BOTTOM
  );
  const frame = $derived(plotFrame(width, { height, top: TITLE_ROW, left: LEFT, right: 12, bottom: BOTTOM }));
  const x = $derived(scaleLinear([0, durationS * MS], [frame.left, frame.right]));

  const placed = $derived.by(() => {
    let top = firstLane;
    return lanes.map((lane) => {
      const start = top + TITLE_ROW;
      top = start + lane.height + LANE_GAP;
      const y: PlotScale = scaleLinear(lane.limits, [start + lane.height, start]);
      const paths = lane.lines.map((line) => ({
        ...line,
        d: linePath(line.values.map((value, k): Point => [x(wave.timeS[k] * MS), y(clamp(value, ...lane.limits))]))
      }));
      return { ...lane, start, y, paths };
    });
  });

  const symbols = $derived(
    digital
      ? Array.from({ length: Math.round(durationS * params.messageHz) }, (_, k) => ({
          bits: symbolBits(kind, k),
          from: x((k / params.messageHz) * MS),
          to: x(((k + 1) / params.messageHz) * MS)
        }))
      : []
  );
</script>

<Plot {frame} bind:width>
  <Axis scale={x} side="bottom" format={(v) => shortNumber(v)} title="ms" grid={!digital} />
  {#each placed as lane (lane.id)}
    <Axis scale={lane.y} side="left" format={(v) => shortNumber(v)} values={lane.ticks} />
  {/each}

  {#each placed as lane (lane.id)}
    <text x="0" y={lane.start - 7} class="title">{lane.title}</text>
  {/each}
  {#if digital}
    <text x="0" y={TITLE_ROW - 7} class="title">Bits je Symbol</text>
    {#each symbols as symbol, k (k)}
      <rect x={symbol.from + 1} y={TITLE_ROW} width={symbol.to - symbol.from - 2} height={BIT_ROW} class="cell" />
      <text x={(symbol.from + symbol.to) / 2} y={TITLE_ROW + 16.5} text-anchor="middle" class="bits">{symbol.bits}</text
      >
      {#if k > 0}<line x1={symbol.from} x2={symbol.from} y1={TITLE_ROW} y2={frame.bottom} class="border" />{/if}
    {/each}
  {/if}

  {#each placed as lane (lane.id)}
    {#each lane.paths as line, k (k)}
      <path
        d={line.d}
        stroke={line.color}
        class="curve"
        class:thin={line.thin}
        stroke-dasharray={line.dashed ? '6 4' : undefined}
      />
    {/each}
  {/each}
  <Cursor
    scale={x}
    value={timeS * MS}
    label="Zeitpunkt"
    format={(v) => `${shortNumber(v)} ms`}
    onchange={(v) => (timeS = v / MS)}
  />
</Plot>

<style>
  .title {
    font-weight: 500;
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 4;
    paint-order: stroke;
  }

  .curve {
    fill: none;
    stroke-width: 2;
    stroke-linejoin: round;
  }

  .thin {
    stroke-width: 1.25;
  }

  .cell {
    fill: var(--color-band);
  }

  .bits {
    font-family: var(--font-mono);
    font-weight: 600;
    fill: var(--color-ink);
  }

  .border {
    stroke: var(--color-line-strong);
  }
</style>
