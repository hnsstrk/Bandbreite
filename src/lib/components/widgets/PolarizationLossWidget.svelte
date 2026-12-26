<script lang="ts">
  /**
   * Polarisationsverlust: Eine lineare Antenne nimmt nur den Teil des E-Felds
   * auf, der längs ihrer Achse liegt. Links die Zerlegung, rechts der Verlust
   * über dem Winkel. Gerechnet wird in PolarizationLossModel.ts.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import {
    Axis,
    Cursor,
    INITIAL_WIDTH,
    MARKER,
    Marks,
    Plot,
    REST,
    SERIES,
    Series,
    measureText,
    plotFrame
  } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { formatLocaleNumber, formatNumber, formatPowerDb } from '$lib/utils/formatting';
  import {
    REAL_ISOLATION_DB,
    TILT_LIMITS,
    TILT_REFERENCE_ANGLES,
    circularLossDb,
    idealLossCurve,
    projectedFieldFactor,
    tiltLossPercent,
    tiltResult
  } from './PolarizationLossModel';
  import PolarizationLossScene from './PolarizationLossScene.svelte';
  import SceneLabel from './SceneLabel.svelte';

  const { min, max } = TILT_LIMITS.angleDeg;
  const [ISOLATION_FROM, ISOLATION_TO] = REAL_ISOLATION_DB;
  /** Ab dieser Bühnenbreite stehen Zerlegung und Kurve nebeneinander. */
  const SIDE_BY_SIDE = 700;
  const SCENE_WIDTH = 330;
  /** Merkwerte der Kurve in Grad */
  const LANDMARKS = [45, 60];

  let angleDeg = $state<number>(TILT_LIMITS.angleDeg.default);
  /** Auswahlfeld liefert einen String; die Umsetzung steht hier. */
  let receiverKind = $state<string>('linear');

  const circular = $derived(receiverKind === 'zirkular');
  const result = $derived(tiltResult(angleDeg));
  const lossDb = $derived(circular ? circularLossDb() : result.lossDb);
  const fieldShare = $derived(circular ? Math.SQRT1_2 : projectedFieldFactor(angleDeg));

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 326, left: 34, right: 14, bottom: 48 }));
  const x = $derived(scaleLinear([min, max], [frame.left, frame.right]));
  const y = $derived(scaleLinear([0, ISOLATION_TO], [frame.bottom, frame.top]));
  const toPoints = (curve: ReturnType<typeof idealLossCurve>) =>
    curve.map((point) => ({ x: point.angleDeg, y: point.lossDb }));
  const IDEAL = toPoints(idealLossCurve(0, ISOLATION_FROM));
  const BEYOND = toPoints(idealLossCurve(ISOLATION_FROM, ISOLATION_TO));
  const lines = $derived([
    { id: 'linear', color: circular ? REST : SERIES[0], points: IDEAL },
    { id: 'jenseits', color: circular ? REST : SERIES[0], dashed: true, points: BEYOND },
    ...(circular
      ? [{ id: 'zirkular', color: SERIES[0], points: [min, max].map((deg) => ({ x: deg, y: circularLossDb() })) }]
      : [])
  ]);
  const marks = $derived([
    ...LANDMARKS.filter((deg) => circular || Math.abs(deg - angleDeg) > 4).map((deg) => ({
      id: String(deg),
      x: x(deg),
      y: y(tiltResult(deg).lossDb),
      text: `${deg}°: ${formatPowerDb(tiltResult(deg).lossDb, 0)}`,
      color: circular ? REST : SERIES[0],
      hollow: true
    })),
    ...(circular
      ? []
      : [
          {
            id: 'aktuell',
            x: x(angleDeg),
            y: y(lossDb),
            text: formatPowerDb(lossDb, 1),
            color: MARKER,
            r: 5,
            priority: 1
          }
        ])
  ]);
  const CIRCULAR_TEXT = 'zirkular: immer 3 dB';
  /** Fläche des Textes unter der Geraden; die Merkwerte weichen ihr aus. */
  const circularBox = $derived({
    x0: frame.right - 8 - measureText(CIRCULAR_TEXT, 12, 600),
    x1: frame.right - 4,
    y0: y(circularLossDb()) + 5,
    y1: y(circularLossDb()) + 21
  });
  const uid = $props.id();
</script>

<WidgetFrame
  title="Polarisationsverlust bei Verdrehung"
  description="Links die Zerlegung des elektrischen Felds: Von seiner Spitze fällt das Lot auf die um Alpha verdrehte Empfangsantenne, nur das Stück längs der Antenne wirkt. Rechts der Verlust über dem Winkel: 3 dB bei 45 Grad, 6 dB bei 60 Grad, danach steil steigend. Reale Antennen erreichen bei 90 Grad 20 bis 30 dB."
  interactive
  footnote="Bei 90° wäre der Verlust ideal unendlich. Annahme: Reale Antennen trennen gekreuzte Polarisationen um 20 bis 30 dB; gerechnet wird mit höchstens 20 dB."
>
  {#snippet children(stageWidth)}
    {@const wide = stageWidth >= SIDE_BY_SIDE}
    <div class="stage" class:stage--split={wide}>
      <PolarizationLossScene
        width={wide ? SCENE_WIDTH : Math.max(280, stageWidth - 16)}
        {angleDeg}
        {circular}
        {fieldShare}
      />
      <Plot {frame} bind:width>
        <pattern id="{uid}-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" x2="0" y1="0" y2="7" class="hatch" />
        </pattern>
        <rect
          x={frame.left}
          y={frame.top}
          width={frame.right - frame.left}
          height={y(ISOLATION_FROM) - frame.top}
          fill="url(#{uid}-hatch)"
        />
        <Axis
          scale={x}
          side="bottom"
          format={(deg) => `${deg}°`}
          values={[0, 15, 30, 45, 60, 75, 90]}
          grid={false}
          title="Verdrehung α"
        />
        <Axis scale={y} side="left" format={(db) => formatLocaleNumber(db)} title="Verlust in dB" />
        <Series {x} {y} {lines} />
        <Cursor
          scale={x}
          bind:value={angleDeg}
          label="Verdrehungswinkel α"
          format={(deg) => `α = ${formatNumber(deg, 0)}°`}
          snap={(deg) => Math.round(deg)}
          readonly={circular}
        />
        <SceneLabel x={frame.left + 10} y={(frame.top + y(ISOLATION_FROM)) / 2 - 3} tone="strong"
          >reale Antennen: 20 bis 30 dB</SceneLabel
        >
        <SceneLabel x={frame.left + 10} y={(frame.top + y(ISOLATION_FROM)) / 2 + 13} tone="quiet"
          >Annahme, gekreuzte Antennen</SceneLabel
        >
        {#if circular}
          <SceneLabel x={frame.right - 4} y={y(lossDb) + 17} anchor="end" tone="strong">{CIRCULAR_TEXT}</SceneLabel>
        {/if}
        <Marks items={marks} obstacles={circular ? [circularBox] : []} sides={['left', 'above', 'right']} />
      </Plot>
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Verlust zweier linearer Antennen über dem Winkel</caption>
      <thead>
        <tr>
          <th scope="col">Winkel α</th>
          <th scope="col">Feldanteil cos α</th>
          <th scope="col">Leistungsanteil cos²α</th>
          <th scope="col">Verlust</th>
        </tr>
      </thead>
      <tbody>
        {#each TILT_REFERENCE_ANGLES as deg (deg)}
          {@const row = tiltResult(deg)}
          <tr>
            <th scope="row">{deg}°</th>
            <td>{formatNumber(projectedFieldFactor(deg), 3)}</td>
            <td>{formatNumber(tiltLossPercent(deg), 1)} %</td>
            <td>{row.capped ? 'über ' : ''}{formatPowerDb(row.lossDb, row.capped ? 0 : 2)}</td>
          </tr>
        {/each}
        <tr>
          <th scope="row">zirkulare Antenne</th>
          <td>{formatNumber(Math.SQRT1_2, 3)}</td>
          <td>{formatNumber(50, 1)} %</td>
          <td>{formatPowerDb(circularLossDb(), 2)}</td>
        </tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select
      label="Empfangsantenne"
      bind:value={receiverKind}
      options={[
        { value: 'linear', label: 'linear (verdrehbar)' },
        { value: 'zirkular', label: 'zirkular (RHCP/LHCP)' }
      ]}
    />
    <Slider
      label="Verdrehungswinkel α"
      bind:value={angleDeg}
      min={TILT_LIMITS.angleDeg.min}
      max={TILT_LIMITS.angleDeg.max}
      step={1}
      disabled={circular}
      format={(v) => `${formatNumber(v, 0)}°`}
      unitSymbol="Grad"
      ticks={[
        { at: 0, label: '0°' },
        { at: 45, label: '45°' },
        { at: 90, label: '90°' }
      ]}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Polarisationsverlust"
      value={formatPowerDb(lossDb, 2)}
      emphasis="hero"
      hint={circular
        ? 'linear ↔ zirkular: immer 3,01 dB'
        : result.capped
          ? 'nur durch die Entkopplung realer Antennen begrenzt'
          : 'L = −10·log₁₀(cos²α)'}
      copyable={false}
    />
    <ResultCard
      label="Ankommende Leistung"
      value={formatNumber(circular ? 50 : result.percent, 1)}
      unit="%"
      hint={circular ? 'die halbe Leistung' : 'Leistungsanteil cos²α'}
      copyable={false}
    />
    <ResultCard
      label="Feldanteil {circular ? '1/√2' : 'cos α'}"
      value={formatNumber(fieldShare, 3)}
      hint="Die Leistung geht mit dem Quadrat"
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    gap: 1.25rem 2.5rem;
  }

  .stage--split {
    grid-template-columns: 330px minmax(0, 1fr);
  }

  .hatch {
    stroke: var(--color-line);
    stroke-width: 2;
  }
</style>
