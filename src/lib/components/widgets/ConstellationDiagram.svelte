<script lang="ts">
  /**
   * I/Q-Ebene des Modulationslabors: Symbole mit Bits, Entscheidungsgrenzen und
   * empfangene Punkte; bei AM, FM, PM und FSK die Bahn des Zeigers. Der orange
   * Zeiger gehört zum Zeitpunkt im Zeitverlauf.
   */
  import { scaleLinear } from 'd3-scale';
  import { Axis, INITIAL_WIDTH, Plot, measureText, plotFrame } from '$lib/components/plot';
  import { formatFixed, formatLocaleNumber } from '$lib/utils/formatting';
  import {
    TWO_PI,
    amEnvelope,
    noiseSigmaFromSnrDb,
    noisyConstellation,
    type WaveformParams
  } from '$lib/utils/modulationMath';
  import {
    basebandAt,
    closestPair,
    decisionBoundaries,
    isDigital,
    isWrong,
    symbolBits,
    symbolPoints,
    type IqPoint,
    type LabKind
  } from './ModulationLabModel';
  import Arrow from './Arrow.svelte';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath, type Point } from './shapes';

  interface Props {
    kind: LabKind;
    params: WaveformParams;
    snrDb: number;
    seed: number;
    timeS: number;
    /** Rauschen zum Zeitpunkt t */
    noise: (timeS: number) => IqPoint;
  }

  let { kind, params, snrDb, seed, timeS, noise }: Props = $props();

  /** Empfangspunkte je Symbol */
  const SAMPLES_PER_SYMBOL = 24;
  /** Punkte einer Zeigerbahn */
  const TRACK_SAMPLES = 160;
  const LIMIT = 1.6;
  const WIDE_LIMIT = 2.2;
  /** Platz neben dem Scheitel der AM, bei Rauschen eine Streuung σ mehr */
  const AM_MARGIN = 0.1;
  /** Ab dieser Streuung braucht die Wolke den weiten Ausschnitt. */
  const WIDE_SIGMA = 0.25;
  const MAX_SIZE = 360;
  const AXIS_ROOM = 30;
  /** Halbe Größe eines Kreuzes in px */
  const CROSS = 3;
  const TICKS = [-2, -1, 0, 1, 2];

  const uid = $props.id();
  let width = $state(INITIAL_WIDTH / 3);
  const size = $derived(Math.min(width, MAX_SIZE));
  const margin = $derived((width - size) / 2);
  const frame = $derived(
    plotFrame(width, { height: size + 26, top: 28, left: margin + AXIS_ROOM, right: margin + 2, bottom: 32 })
  );
  const limit = $derived.by(() => {
    if (kind === 'am') {
      return Math.max(LIMIT, amEnvelope(params.amDepth, 1) + AM_MARGIN + noiseSigmaFromSnrDb(snrDb));
    }
    return noiseSigmaFromSnrDb(snrDb) > WIDE_SIGMA ? WIDE_LIMIT : LIMIT;
  });
  const x = $derived(scaleLinear([-limit, limit], [frame.left, frame.right]));
  const y = $derived(scaleLinear([-limit, limit], [frame.bottom, frame.top]));
  const place = (point: IqPoint): Point => [x(point.i), y(point.q)];
  const inside = (point: IqPoint) => Math.abs(point.i) <= limit && Math.abs(point.q) <= limit;
  /** Ein Unterpfad der Länge null je Punkt: Runde Linienenden machen ihn sichtbar. */
  const dots = (list: IqPoint[]) => list.map((p) => `M${x(p.i).toFixed(1)} ${y(p.q).toFixed(1)}h0`).join('');

  const points = $derived(symbolPoints(kind));
  const samples = $derived(noisyConstellation(points, snrDb, seed, SAMPLES_PER_SYMBOL).filter(inside));
  const crosses = $derived(
    samples
      .filter((sample) => isWrong(points, sample))
      .map((sample) => {
        const [px, py] = place(sample);
        const start = `M${(px - CROSS).toFixed(1)} ${(py - CROSS).toFixed(1)}`;
        return `${start}l${2 * CROSS} ${2 * CROSS}m0 ${-2 * CROSS}l${-2 * CROSS} ${2 * CROSS}`;
      })
      .join('')
  );

  /** Bahn über eine Periode der Nachricht; FSK dreht volle Kreise. */
  const track = $derived.by((): IqPoint[] => {
    if (points.length > 0) return [];
    return Array.from({ length: TRACK_SAMPLES + 1 }, (_, k) => {
      const share = k / TRACK_SAMPLES;
      if (kind === 'fsk') return { i: Math.cos(TWO_PI * share), q: Math.sin(TWO_PI * share) };
      return basebandAt(kind, share / params.messageHz, params);
    });
  });
  const cloud = $derived(
    points.length > 0
      ? samples.filter((sample) => !isWrong(points, sample))
      : noisyConstellation(
          track.map((point, index) => ({ ...point, index, bits: '' })),
          snrDb,
          seed,
          1
        ).filter(inside)
  );

  const pointer = $derived.by(() => {
    const clean = basebandAt(kind, timeS, params);
    const disturbance = noise(timeS);
    return { i: clean.i + disturbance.i, q: clean.q + disturbance.q };
  });
  const currentBits = $derived(isDigital(kind) ? symbolBits(kind, Math.floor(timeS * params.messageHz)) : '');

  const pair = $derived(closestPair(points));
  /** Alle Bits nur, wenn sie zwischen die Punkte passen; sonst allein das gewählte Symbol. */
  const showBits = $derived(pair !== null && x(pair.distance) - x(0) > measureText(points[0].bits, 12, 600) + 8);
</script>

<Plot {frame} bind:width>
  <text x={margin} y="16" class="title"
    >I/Q-Ebene: {points.length > 0 ? 'Symbole und Empfang' : 'Bahn des Zeigers'}</text
  >
  <Axis scale={x} side="bottom" format={(v) => formatLocaleNumber(v)} values={TICKS} />
  <Axis scale={y} side="left" format={(v) => formatLocaleNumber(v)} values={TICKS} />

  <clipPath id="{uid}-clip">
    <rect x={frame.left} y={frame.top} width={frame.right - frame.left} height={frame.bottom - frame.top} />
  </clipPath>
  <g clip-path="url(#{uid}-clip)">
    {#each decisionBoundaries(kind, limit) as [i1, q1, i2, q2], k (k)}
      <line x1={x(i1)} y1={y(q1)} x2={x(i2)} y2={y(q2)} class="boundary" />
    {/each}
    <path d={dots(cloud)} class="cloud" />
    <path d={linePath(track.map(place))} class="track" />
    <path d={crosses} class="wrong" />
    {#each points as point (point.index)}
      <circle cx={x(point.i)} cy={y(point.q)} r={showBits ? 5 : 3.5} class="ideal" />
    {/each}
    <Arrow from={[x(0), y(0)]} to={place(pointer)} color="var(--color-marker)" width={2} />
  </g>

  {#each points as point (point.index)}
    {#if showBits || point.bits === currentBits}
      <SceneLabel x={x(point.i)} y={y(point.q) - 10} anchor="middle" tone="strong">{point.bits}</SceneLabel>
    {/if}
  {/each}
  <SceneLabel x={frame.left + 5} y={frame.top + 14} tone="strong">Q</SceneLabel>
  <SceneLabel x={frame.right - 5} y={y(0) + 16} anchor="end" tone="strong">I</SceneLabel>
  {#if kind === 'fsk'}
    <SceneLabel x={x(0)} y={frame.bottom - 6} anchor="middle">Bit 1 dreht links, Bit 0 rechts herum</SceneLabel>
  {:else if pair}
    <SceneLabel x={frame.right - 4} y={frame.bottom - 6} anchor="end">
      kleinster Abstand {formatFixed(pair.distance, 2)}
    </SceneLabel>
  {/if}
</Plot>

<style>
  .title {
    font-weight: 500;
    fill: var(--color-ink);
  }

  .boundary {
    stroke: var(--color-ink-subtle);
    stroke-dasharray: 6 4;
  }

  .cloud {
    fill: none;
    stroke: var(--color-series-1);
    stroke-width: 3.5;
    stroke-linecap: round;
    stroke-opacity: 0.4;
  }

  .track {
    fill: none;
    stroke: var(--color-series-1);
    stroke-width: 2;
  }

  .wrong {
    fill: none;
    stroke: var(--color-ink);
    stroke-width: 1.25;
  }

  .ideal {
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 1.5;
  }
</style>
