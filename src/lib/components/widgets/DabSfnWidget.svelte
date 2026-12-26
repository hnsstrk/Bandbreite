<script lang="ts">
  /**
   * DAB-Gleichwellennetz: zwei Sender auf derselben Frequenz. Oben die Karte mit
   * verschiebbarem Empfänger, unten die Ankunftszeiten gegen das Schutzintervall.
   * Rechnung in DabSfnModel.ts (ETSI EN 300 401, Tab. 38).
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { Axis, INITIAL_WIDTH, Plot, SERIES, measureText, plotFrame, shortNumber } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { formatDistance, formatFrequency, formatNumber, formatPowerDb } from '$lib/utils/formatting';
  import DabSfnMap from './DabSfnMap.svelte';
  import SceneLabel from './SceneLabel.svelte';
  import { blockBandwidthHz, computeDabSfn, guardDistanceM, DAB_MODES, DAB_SFN_LIMITS } from './DabSfnModel';

  const MICRO = 1e6;
  const TIME_HEIGHT = 170;
  /** Die Zeitachse reicht über das Schutzintervall hinaus. */
  const TIME_MARGIN = 1.35;
  /** Unter diesem Anteil der Breite steht der Text rechts vom zweiten Signal. */
  const FLIP_SHARE = 0.55;

  let modeId = $state('I');
  let spacingM = $state<number>(DAB_SFN_LIMITS.spacingM.default);
  let positionPercent = $state<number>(DAB_SFN_LIMITS.positionPercent.default);
  let offsetPercent = $state<number>(DAB_SFN_LIMITS.offsetPercent.default);

  const mode = $derived(DAB_MODES.find((entry) => entry.id === modeId) ?? DAB_MODES[0]);
  const result = $derived(
    computeDabSfn(spacingM, positionPercent / 100, mode.guardS, (offsetPercent / 100) * spacingM)
  );
  const options = DAB_MODES.map((entry) => ({ value: entry.id, label: entry.label }));
  const us = (seconds: number) => `${formatNumber(seconds * MICRO, 0)} µs`;
  const formatOffset = (percent: number) =>
    percent < 0 ? `−${formatDistance((-percent / 100) * spacingM, 1)}` : formatDistance((percent / 100) * spacingM, 1);

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: TIME_HEIGHT, top: 44, left: 8, right: 16, bottom: 50 }));
  const t = $derived(
    scaleLinear([0, Math.max(mode.guardS, result.delayS) * MICRO * TIME_MARGIN], [frame.left, frame.right])
  );
  const second = $derived(t(result.delayS * MICRO));
  const flip = $derived(second > frame.left + (frame.right - frame.left) * FLIP_SHARE);
  /** Farben wie auf der Karte: Das erste Signal kommt vom näheren Sender. */
  const nearFirst = $derived(result.distance1M <= result.distance2M);

  const firstText = $derived(`erstes Signal, Sender ${nearFirst ? 1 : 2}`);
  const secondTitle = $derived(`zweites Signal ${result.withinGuard ? 'trägt bei' : 'stört'}`);
  const secondText = $derived(`${us(result.delayS)} später, ${formatNumber(result.levelDifferenceDb, 1)} dB schwächer`);

  const limitX = $derived(t(mode.guardS * MICRO));
  const limitText = $derived(`Ende des Schutzintervalls ${us(mode.guardS)}`);
  /** Halbe Breite der Grenzbeschriftung; hält sie am Rand im Bild. */
  const limitHalf = $derived(measureText(limitText, 12, 600) / 2 + 2);
  /** Stücke der Grenzlinie: Wo eine Beschriftung auf ihr liegt, setzt sie aus. */
  const limitParts = $derived.by(() => {
    const crosses = (from: number, to: number) => limitX > from - 4 && limitX < to + 4;
    const start = t(0) + 8;
    const wide = Math.max(measureText(secondTitle, 12, 600), measureText(secondText));
    const cuts = [
      crosses(start, start + measureText(firstText)) && [8, 24],
      crosses(...((flip ? [second - 8 - wide, second - 8] : [second + 8, second + 8 + wide]) as [number, number])) && [
        34, 66
      ]
    ].filter((cut) => cut !== false);
    const edges = [0, ...cuts.flat(), frame.bottom - frame.top];
    return Array.from({ length: edges.length / 2 }, (_, i) => [edges[2 * i], edges[2 * i + 1]]);
  });
</script>

<WidgetFrame
  title="Gleichwellennetz: Laufzeitunterschied und Schutzintervall"
  description="Zwei Sender strahlen denselben DAB-Block ab. Die Karte zeigt den verschiebbaren Empfänger und, wo es sie gibt, die Gebiete, in denen der Wegunterschied länger ist als das Schutzintervall. Darunter stehen die Ankunftszeiten beider Signale."
  interactive
  footnote="Maßstäbliche Karte, ebenes Gelände, Pegel wie im Freiraum. Reale Netze haben mehr als zwei Sender und ungleiche Sendeleistungen. Schutzintervall des {mode.label.split(
    ' ('
  )[0]}: {us(mode.guardS)} — das entspricht einem Wegunterschied von {formatDistance(
    guardDistanceM(mode.guardS),
    1
  )}. Quelle: ETSI EN 300 401, Tab. 38."
>
  <DabSfnMap {spacingM} guardS={mode.guardS} bind:positionPercent bind:offsetPercent {result} />

  <Plot {frame} bind:width>
    <text x="0" y="14" class="title">Ankunft der beiden Signale am Empfänger</text>
    <rect
      x={t(0)}
      y={frame.top}
      width={t(mode.guardS * MICRO) - t(0)}
      height={frame.bottom - frame.top}
      class="guard"
    />
    <Axis
      scale={t}
      side="bottom"
      format={(v) => shortNumber(v)}
      title="Zeit nach dem ersten Signal in µs"
      grid={false}
    />
    {#each limitParts as [from, to] (from)}
      <line x1={limitX} x2={limitX} y1={frame.top + from} y2={frame.top + to} class="limit" />
    {/each}
    <SceneLabel
      x={Math.max(limitHalf, Math.min(frame.right - limitHalf, limitX))}
      y={frame.top - 8}
      anchor="middle"
      tone="strong"
      text={limitText}
    />
    <line
      x1={t(0)}
      x2={t(0)}
      y1={frame.top + 8}
      y2={frame.bottom}
      stroke={nearFirst ? SERIES[0] : SERIES[1]}
      class="signal"
    />
    <line
      x1={second}
      x2={second}
      y1={frame.top + 30}
      y2={frame.bottom}
      stroke={nearFirst ? SERIES[1] : SERIES[0]}
      class="signal"
    />
    <SceneLabel x={t(0) + 8} y={frame.top + 20} text={firstText} />
    <SceneLabel
      x={second + (flip ? -8 : 8)}
      y={frame.top + 46}
      anchor={flip ? 'end' : 'start'}
      tone="strong"
      text={secondTitle}
    />
    <SceneLabel x={second + (flip ? -8 : 8)} y={frame.top + 62} anchor={flip ? 'end' : 'start'} text={secondText} />
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Aktuelle Werte des Gleichwellennetzes</caption>
      <tbody>
        <tr><th>Übertragungsmodus</th><td>{mode.label}</td></tr>
        <tr><th>Schutzintervall</th><td>{us(mode.guardS)}</td></tr>
        <tr><th>Senderabstand</th><td>{formatDistance(spacingM, 1)}</td></tr>
        <tr><th>Abstand zu Sender 1</th><td>{formatDistance(result.distance1M, 1)}</td></tr>
        <tr><th>Abstand zu Sender 2</th><td>{formatDistance(result.distance2M, 1)}</td></tr>
        <tr><th>Wegunterschied</th><td>{formatDistance(result.pathDifferenceM, 1)}</td></tr>
        <tr><th>Laufzeitunterschied</th><td>{us(result.delayS)}</td></tr>
        <tr><th>Pegelunterschied</th><td>{formatPowerDb(result.levelDifferenceDb, 1)}</td></tr>
        <tr><th>Im Schutzintervall</th><td>{result.withinGuard ? 'ja' : 'nein'}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select label="Übertragungsmodus" bind:value={modeId} {options} />
    <Slider
      label="Senderabstand"
      bind:value={spacingM}
      min={DAB_SFN_LIMITS.spacingM.min}
      max={DAB_SFN_LIMITS.spacingM.max}
      step={1000}
      format={(v) => formatDistance(v, 1)}
      unitSymbol="m"
    />
    <Slider
      label="Empfänger längs der Strecke"
      bind:value={positionPercent}
      min={DAB_SFN_LIMITS.positionPercent.min}
      max={DAB_SFN_LIMITS.positionPercent.max}
      step={1}
      format={formatOffset}
      unitSymbol="ab Sender 1"
    />
    <Slider
      label="Empfänger quer zur Strecke"
      bind:value={offsetPercent}
      min={DAB_SFN_LIMITS.offsetPercent.min}
      max={DAB_SFN_LIMITS.offsetPercent.max}
      step={1}
      format={formatOffset}
      unitSymbol="quer zur Strecke"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Laufzeitunterschied"
      value={us(result.delayS)}
      hint="Wegunterschied {formatDistance(result.pathDifferenceM, 1)}"
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Schutzintervall entspricht"
      value={formatDistance(guardDistanceM(mode.guardS), 1)}
      hint="{us(mode.guardS)} · c"
      copyable={false}
    />
    <ResultCard
      label={result.withinGuard ? 'Gewinn durch Signaladdition' : 'Überschreitung'}
      value={result.withinGuard ? formatPowerDb(result.combinedGainDb, 1) : formatDistance(-result.marginM, 1)}
      hint={result.withinGuard
        ? `Pegelunterschied ${formatPowerDb(result.levelDifferenceDb, 1)}`
        : 'so weit liegt das Echo hinter dem Schutzintervall'}
      copyable={false}
    />
  {/snippet}

  {#snippet note()}
    <Callout tone={result.withinGuard ? 'tip' : 'warning'} title="Was das Schutzintervall leistet">
      {mode.noteDE} Ein Block ist {formatFrequency(blockBandwidthHz(mode), 3)} breit ({formatNumber(mode.carriers, 0)} Unterträger
      im Abstand von {formatFrequency(mode.carrierSpacingHz, 0)}). Solange das zweite Signal innerhalb von {us(
        mode.guardS
      )} eintrifft, wertet der Empfänger es als Teil desselben Symbols und gewinnt Pegel; danach fällt es in das nächste Symbol
      und wirkt als Störer.
    </Callout>
  {/snippet}
</WidgetFrame>

<style>
  .title {
    font-weight: 500;
    fill: var(--color-ink);
  }

  .guard {
    fill: var(--color-band);
    fill-opacity: 0.5;
  }

  .limit {
    stroke: var(--color-ink);
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }

  .signal {
    stroke-width: 5;
  }
</style>
