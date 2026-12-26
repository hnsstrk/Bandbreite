<script lang="ts">
  /**
   * Zweiwege-Ausbreitung: direkte und bodenreflektierte Welle überlagern sich.
   * Links der Empfangspegel über dem Abstand mit Einbrüchen und Bruchdistanz,
   * daneben der Seitenriss mit eigenem Maßstab. Gerechnet wird in TwoRayModel.ts.
   */
  import { scaleLinear, scaleLog } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import {
    Axis,
    Cursor,
    INITIAL_WIDTH,
    Plot,
    REST,
    SERIES,
    Series,
    Threshold,
    measureText,
    plotFrame,
    shortLength,
    shortNumber
  } from '$lib/components/plot';
  import { COMPACT_BELOW } from '$lib/components/plot/frame.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import {
    formatDistance,
    formatFrequency,
    formatNumber,
    formatPowerDb,
    formatWavelength
  } from '$lib/utils/formatting';
  import { calculateFSPL, frequencyToWavelength } from '$lib/utils/calculations';
  import { TWO_RAY_LIMITS, breakpointDistanceM, twoRayAt, twoRayCurve, twoRayPathLossDb } from './TwoRayModel';

  const { min: MIN_M, max: MAX_M } = TWO_RAY_LIMITS.distanceM;
  /** Bezugspunkt der Pegelachse */
  const REFERENCE_M = 1;
  /** Stützstellen: dicht genug für die schnellen Schwankungen bei 6 GHz */
  const SAMPLES = 1600;

  let txHeightM = $state<number>(TWO_RAY_LIMITS.txHeightM.default);
  let rxHeightM = $state<number>(TWO_RAY_LIMITS.rxHeightM.default);
  let frequencyHz = $state<number>(TWO_RAY_LIMITS.frequencyHz.default);
  let distanceM = $state<number>(TWO_RAY_LIMITS.distanceM.default);
  let width = $state(INITIAL_WIDTH);
  let sceneWidth = $state(INITIAL_WIDTH / 2);

  const wavelengthM = $derived(frequencyToWavelength(frequencyHz));
  const point = $derived(twoRayAt(distanceM, frequencyHz, txHeightM, rxHeightM));
  const phaseDeg = $derived((point.phaseRad * 180) / Math.PI);
  const breakpoint = $derived(breakpointDistanceM(txHeightM, rxHeightM, wavelengthM));
  /** Auf den Meter genau, sonst stünde neben der 1-km-Marke noch einmal „1 km" */
  const breakpointText = $derived(`${formatNumber(breakpoint, breakpoint < 10 ? 1 : 0)} m`);
  const curve = $derived(twoRayCurve(frequencyHz, txHeightM, rxHeightM, MIN_M, MAX_M, SAMPLES));

  /** Pegel gegenüber der Freiraumdämpfung in 1 m Abstand */
  const reference = $derived(calculateFSPL(REFERENCE_M, frequencyHz));
  const level = (lossDb: number) => reference - lossDb;
  const steep = (atM: number) => level(twoRayPathLossDb(atM, txHeightM, rxHeightM));

  /** Die Namen der Geraden stehen rechts neben ihrem Ende; breite Fassung mit vollem Wortlaut. */
  const wide = $derived(width >= COMPACT_BELOW);
  const freeSpaceName = $derived(wide ? 'Freiraum, 20 dB je Dekade' : '20 dB');
  const frame = $derived(
    plotFrame(width, { kind: 'curve', bottom: 50, right: measureText(freeSpaceName, 12, 600) + 12 })
  );
  const x = $derived(scaleLog([MIN_M, MAX_M], [frame.left, frame.right]));
  const floor = $derived(Math.floor((Math.min(steep(MAX_M), level(calculateFSPL(MAX_M, frequencyHz))) - 10) / 20) * 20);
  const y = $derived(scaleLinear([floor, 0], [frame.bottom, frame.top]));
  const lines = $derived([
    {
      id: 'freiraum',
      label: freeSpaceName,
      color: REST,
      dashed: true,
      points: [MIN_M, MAX_M].map((atM) => ({ x: atM, y: level(calculateFSPL(atM, frequencyHz)) }))
    },
    {
      id: 'steil',
      label: breakpoint < MAX_M ? (wide ? '40 dB je Dekade' : '40 dB') : undefined,
      color: SERIES[1],
      dashed: true,
      points: [Math.max(breakpoint, MIN_M), MAX_M]
        .filter((atM) => atM <= MAX_M)
        .map((atM) => ({ x: atM, y: steep(atM) }))
    },
    {
      id: 'zweiwege',
      color: SERIES[0],
      points: curve.map((p) => ({ x: p.distanceM, y: Math.max(level(p.totalLossDb), floor) }))
    }
  ]);

  // Seitenriss
  const scene = $derived(plotFrame(sceneWidth, { height: 240, left: 48, right: 76, bottom: 52 }));
  const sx = $derived(scaleLinear([0, distanceM], [scene.left, scene.right]));
  const top = $derived(Math.max(txHeightM, rxHeightM) * 1.25);
  const sy = $derived(scaleLinear([0, top], [scene.bottom, scene.top]));
  const txName = $derived(`Sender, ${shortLength(txHeightM)}`);
  /** Steht der Empfänger höher, steigt der direkte Weg am Namen vorbei: Der Name rückt darüber. */
  const txNameY = $derived.by(() => {
    const share = (8 + measureText(txName, 12, 600)) / (sx(distanceM) - sx(0));
    return Math.min(sy(txHeightM), sy(txHeightM + (rxHeightM - txHeightM) * share)) - 8;
  });
  const reflectM = $derived((distanceM * txHeightM) / (txHeightM + rxHeightM));
  /** Der Name des reflektierten Wegs steht auf der Seite der höheren Antenne, dort ist unter dem Strahl Platz. */
  const freeLeft = $derived(txHeightM >= rxHeightM);
  /** Stelle für „direkt“ auf dem Weg, mit Abstand zum Namen des Senders */
  const directShare = $derived(freeLeft ? 0.4 : 0.8);
</script>

<WidgetFrame
  title="Zweiwege-Ausbreitung und Mehrwegeschwund"
  description="Empfangspegel über dem Abstand: Vor der Bruchdistanz wechseln Gipfel und tiefe Einbrüche, dahinter fällt der Pegel doppelt so steil wie im Freiraum. Daneben der Seitenriss mit direkter und am Boden reflektierter Welle."
  stacked
  interactive
  footnote="Gestrichelt: Gefälle je Zehnfaches an Abstand, 20 dB im Freiraum und 40 dB hinter der Bruchdistanz. Ebener, gut leitender Boden und streifender Einfall: Die Reflexion dreht die Phase um 180°. Modell nach Rappaport, Wireless Communications, Abschnitt 4.6. Seitenriss: Höhen überhöht."
>
  <div class="views">
    <Plot {frame} bind:width>
      <Axis scale={x} side="bottom" title="Abstand" format={shortLength} />
      <Axis scale={y} side="left" title="Empfangspegel gegenüber 1 m (dB)" format={shortNumber} />
      {#if breakpoint > MIN_M && breakpoint < MAX_M}
        <Threshold scale={x} value={breakpoint} axis="x" label="Bruchdistanz {breakpointText}" />
      {/if}
      <Series {x} {y} {lines} />
      <Cursor scale={x} bind:value={distanceM} label="Abstand" format={(m) => shortLength(m)} />
    </Plot>

    <Plot frame={scene} bind:width={sceneWidth}>
      <Axis scale={sy} side="left" title="Höhe (m)" format={shortNumber} grid={false} />
      <Axis scale={sx} side="bottom" title="Abstand (m)" format={shortNumber} grid={false} />
      <path d="M{sx(0)} {sy(txHeightM)}L{sx(distanceM)} {sy(rxHeightM)}" class="ray" stroke={SERIES[0]} />
      <path
        d="M{sx(0)} {sy(txHeightM)}L{sx(reflectM)} {sy(0)}L{sx(distanceM)} {sy(rxHeightM)}"
        class="ray"
        stroke={SERIES[1]}
      />
      <path d="M{sx(0)} {sy(0)}V{sy(txHeightM)}M{sx(distanceM)} {sy(0)}V{sy(rxHeightM)}" class="mast" />
      <text x={sx(0) + 8} y={txNameY}>{txName}</text>
      <text x={sx(distanceM) + 8} y={sy(rxHeightM) - 4}>Empfänger</text>
      <text x={sx(distanceM) + 8} y={sy(rxHeightM) + 11}>{shortLength(rxHeightM)}</text>
      <text
        x={sx(distanceM * directShare) + (freeLeft ? 4 : -4)}
        y={sy(txHeightM + (rxHeightM - txHeightM) * directShare) - 8}
        text-anchor={freeLeft ? 'start' : 'end'}
        class="note">direkt</text
      >
      <text
        x={freeLeft ? sx(0) + 10 : sx(distanceM) - 10}
        y={sy(0) - 10}
        text-anchor={freeLeft ? 'start' : 'end'}
        class="note">am Boden reflektiert</text
      >
    </Plot>
  </div>

  {#snippet dataTable()}
    <table>
      <caption>Zweiwege-Ausbreitung bei den eingestellten Werten</caption>
      <tbody>
        <tr><th>Frequenz</th><td>{formatFrequency(frequencyHz, 2)} (λ = {formatWavelength(wavelengthM, 3)})</td></tr>
        <tr><th>Antennenhöhen</th><td>{formatDistance(txHeightM, 0)} / {formatDistance(rxHeightM, 0)}</td></tr>
        <tr><th>Abstand</th><td>{formatDistance(distanceM, 0)}</td></tr>
        <tr><th>Direkter Weg</th><td>{formatDistance(point.paths.directM, 2)}</td></tr>
        <tr><th>Reflektierter Weg</th><td>{formatDistance(point.paths.reflectedM, 2)}</td></tr>
        <tr><th>Umweg der reflektierten Welle</th><td>{formatWavelength(point.paths.deltaM, 3)}</td></tr>
        <tr><th>Phase durch den Umweg</th><td>{formatNumber(phaseDeg, 1)}°</td></tr>
        <tr><th>Phasensprung der Reflexion</th><td>180°</td></tr>
        <tr><th>Freiraumdämpfung</th><td>{formatPowerDb(point.fsplDb, 1)}</td></tr>
        <tr><th>Gesamtdämpfung</th><td>{formatPowerDb(point.totalLossDb, 1)}</td></tr>
        <tr><th>Abweichung vom Freiraum</th><td>{formatPowerDb(point.relativeDb, 1, true)}</td></tr>
        <tr><th>Bruchdistanz</th><td>{breakpointText}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Sendeantenne"
      bind:value={txHeightM}
      min={TWO_RAY_LIMITS.txHeightM.min}
      max={TWO_RAY_LIMITS.txHeightM.max}
      step={1}
      format={(v) => formatDistance(v, 0)}
      unitSymbol="m"
    />
    <Slider
      label="Empfangsantenne"
      bind:value={rxHeightM}
      min={TWO_RAY_LIMITS.rxHeightM.min}
      max={TWO_RAY_LIMITS.rxHeightM.max}
      step={0.5}
      format={(v) => formatDistance(v, 1)}
      unitSymbol="m"
    />
    <Slider
      label="Frequenz"
      bind:value={frequencyHz}
      min={TWO_RAY_LIMITS.frequencyHz.min}
      max={TWO_RAY_LIMITS.frequencyHz.max}
      scale="log"
      format={(v) => formatFrequency(v, 2)}
      unitSymbol="Hz"
    />
    <Slider
      label="Abstand"
      bind:value={distanceM}
      min={TWO_RAY_LIMITS.distanceM.min}
      max={TWO_RAY_LIMITS.distanceM.max}
      scale="log"
      format={(v) => formatDistance(v, 0)}
      unitSymbol="m"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Abweichung vom Freiraum"
      value={formatPowerDb(point.relativeDb, 1, true)}
      emphasis="hero"
      hint={distanceM > breakpoint ? 'hinter der Bruchdistanz' : 'vor der Bruchdistanz'}
      copyable={false}
    />
    <ResultCard label="Gesamtdämpfung" value={formatPowerDb(point.totalLossDb, 1)} copyable={false} />
    <ResultCard label="Bruchdistanz" value={breakpointText} hint="4 · Sendehöhe · Empfangshöhe / λ" copyable={false} />
    <ResultCard
      label="Umweg der reflektierten Welle"
      value={formatWavelength(point.paths.deltaM, 1)}
      hint="{formatNumber(phaseDeg, 0)}° Phase, dazu 180° durch die Reflexion"
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .views {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  @media (min-width: 1200px) {
    .views {
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
      align-items: end;
    }
  }

  .ray {
    fill: none;
    stroke-width: 2;
  }

  .mast {
    fill: none;
    stroke: var(--color-ink);
    stroke-width: 3;
  }

  text {
    font-size: 12px;
    font-weight: 600;
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 4;
    paint-order: stroke;
  }

  .note {
    font-weight: 400;
    fill: var(--color-ink-muted);
  }
</style>
