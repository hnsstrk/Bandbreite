<script lang="ts">
  /**
   * Zellraster und Frequenzwiederverwendung: Sechseckraster mit wählbarer
   * Clustergröße, dazu die Clustergrößen im Vergleich. Rechnung in
   * CellReuseModel.ts (Rappaport §3.3/3.5).
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { INITIAL_WIDTH, Plot, plotFrame } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { formatDistance, formatNumber, formatPowerDb } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';
  import {
    cellGroup,
    channelsPerCell,
    clusterRepresentatives,
    coChannelCells,
    coChannelCirDb,
    hexCells,
    hexCenter,
    hexCorner,
    hexPoints,
    reuseDistanceM,
    reuseRatio,
    CELL_REUSE_LIMITS,
    CLUSTER_OPTIONS,
    CO_CHANNEL_INTERFERERS
  } from './CellReuseModel';

  /** Ringe des gezeichneten Rasters um die Mittelzelle */
  const RINGS = 3;
  /** Breite und Höhe des Rasters in Zellradien */
  const SPAN = { x: Math.sqrt(3) * (2 * RINGS + 1), y: 3 * RINGS + 2 };
  const MAX_SIZE = 38;
  /** Halbe Breite der Beschriftung „D = 9,2 km" in px */
  const LABEL_HALF_WIDTH = 34;
  const SIDE_BY_SIDE = 760;

  let clusterId = $state('7');
  let cellRadiusM = $state<number>(CELL_REUSE_LIMITS.cellRadiusM.default);
  let pathLossExponent = $state<number>(CELL_REUSE_LIMITS.pathLossExponent.default);
  let channelCount = $state<number>(CELL_REUSE_LIMITS.channelCount.default);

  const cluster = $derived(CLUSTER_OPTIONS.find((option) => String(option.n) === clusterId) ?? CLUSTER_OPTIONS[3]);
  const cirDb = $derived(coChannelCirDb(cluster.n, pathLossExponent));
  const distanceM = $derived(reuseDistanceM(cellRadiusM, cluster.n));
  const perCell = $derived(channelsPerCell(channelCount, cluster.n));

  let width = $state(INITIAL_WIDTH / 2);
  const size = $derived(Math.min(MAX_SIZE, (width - 4) / SPAN.x));
  const frame = $derived(
    plotFrame(width, { height: Math.ceil(size * SPAN.y) + 4, top: 2, left: 2, right: 2, bottom: 2 })
  );
  const origin = $derived({ x: width / 2, y: frame.height / 2 });
  const place = (q: number, r: number) => {
    const center = hexCenter(q, r, size);
    return { x: origin.x + center.x, y: origin.y + center.y };
  };
  const cells = $derived.by(() => {
    const reps = clusterRepresentatives(cluster.i, cluster.j);
    const home = cellGroup(0, 0, cluster.i, cluster.j, reps);
    return hexCells(RINGS).map((cell) => {
      const group = cellGroup(cell.q, cell.r, cluster.i, cluster.j, reps);
      return { id: `${cell.q}:${cell.r}`, ...place(cell.q, cell.r), group, same: group === home };
    });
  });
  const neighbours = $derived(coChannelCells(cluster.i, cluster.j).map((cell) => place(cell.q, cell.r)));
  const radiusEnd = $derived(hexCorner(origin.x, origin.y, size, 3));
  /** Der Nachbar rechts trägt die Beschriftung D. */
  const labelled = $derived(neighbours.reduce((best, cell) => (cell.x > best.x ? cell : best)));

  /** Mitte der Beschriftung D: über der Linie, bei steiler Linie weiter weg */
  const tag = $derived({
    x: (origin.x + labelled.x) / 2,
    y: (origin.y + labelled.y) / 2 - 12 - (LABEL_HALF_WIDTH * Math.abs(labelled.y - origin.y)) / (labelled.x - origin.x)
  });

  const options = CLUSTER_OPTIONS.map((option) => ({
    value: String(option.n),
    label: `N = ${option.n} (i = ${option.i}, j = ${option.j})`
  }));
</script>

<WidgetFrame
  title="Zellraster und Frequenzwiederverwendung"
  description="Sechseckraster aus Funkzellen. Blaue Zellen nutzen dieselbe Kanalgruppe wie die Mittelzelle. Linien verbinden sie mit ihren sechs nächsten Gleichkanalzellen im Wiederverwendungsabstand D. Daneben stehen Störabstand und Kanäle je Zelle für alle Clustergrößen."
  footnote="Schematisch: Reale Zellen folgen Gelände und Bebauung. N = i² + i·j + j², D = R·√(3N), Störabstand nach Rappaport, Wireless Communications, §3.3 und §3.5. Die LTE-Simulationen von 3GPP setzen dieselbe Frequenz in jeder Zelle an (N = 1, TR 36.942, §5.1.1.4). Gegen die Störungen sprechen sich die Zellen über Zeit und Frequenz ab (TR 25.912, §7.2.2.7). Annahme: Auch LTE- und 5G-Netze im Betrieb arbeiten meist mit N = 1."
>
  {#snippet children(stageWidth)}
    <div class="stage" class:stage--split={stageWidth >= SIDE_BY_SIDE}>
      <div>
        <Plot {frame} bind:width>
          {#each cells as cell (cell.id)}
            <polygon points={hexPoints(cell.x, cell.y, size)} class:same={cell.same} />
          {/each}
          {#each neighbours as cell, index (index)}
            <line x1={origin.x} y1={origin.y} x2={cell.x} y2={cell.y} class="reuse" />
            <circle cx={cell.x} cy={cell.y} r="4" class="dot" />
          {/each}
          {#each cells as cell (cell.id)}
            {#if !cell.same && !(Math.abs(cell.x - tag.x) < LABEL_HALF_WIDTH + 8 && Math.abs(cell.y - tag.y) < 16)}
              <text x={cell.x} y={cell.y + 4} text-anchor="middle">{cell.group + 1}</text>
            {/if}
          {/each}
          <line x1={origin.x} y1={origin.y} x2={radiusEnd.x} y2={radiusEnd.y} class="radius" />
          <circle cx={origin.x} cy={origin.y} r="4" class="dot" />
          <SceneLabel x={radiusEnd.x - 4} y={radiusEnd.y + 12} anchor="end" tone="strong" text="R" />
          <SceneLabel x={tag.x} y={tag.y + 4} anchor="middle" text="D = {formatDistance(distanceM, 1)}" />
        </Plot>
      </div>
      <table class="compare">
        <caption>Größere Cluster stören weniger, haben aber weniger Kanäle je Zelle</caption>
        <thead>
          <tr
            ><th scope="col">Cluster</th><th scope="col">D/R</th><th scope="col">Störabstand</th><th scope="col"
              >Kanäle je Zelle</th
            ></tr
          >
        </thead>
        <tbody>
          {#each CLUSTER_OPTIONS as option (option.n)}
            <tr class:current={option.n === cluster.n}>
              <th scope="row">N = {option.n}</th>
              <td>{formatNumber(reuseRatio(option.n), 2)}</td>
              <td>{formatPowerDb(coChannelCirDb(option.n, pathLossExponent), 1)}</td>
              <td>{formatNumber(channelsPerCell(channelCount, option.n), 0)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Aktuelle Werte der Frequenzwiederverwendung</caption>
      <tbody>
        <tr><th>Clustergröße N</th><td>{formatNumber(cluster.n, 0)}</td></tr>
        <tr><th>Zellradius R</th><td>{formatDistance(cellRadiusM, 1)}</td></tr>
        <tr><th>Wiederverwendungsabstand D</th><td>{formatDistance(distanceM, 1)}</td></tr>
        <tr><th>Verhältnis D/R</th><td>{formatNumber(reuseRatio(cluster.n), 2)}</td></tr>
        <tr><th>Pfadverlustexponent</th><td>{formatNumber(pathLossExponent, 1)}</td></tr>
        <tr><th>Gleichkanal-Störabstand C/I</th><td>{formatPowerDb(cirDb, 1)}</td></tr>
        <tr><th>Kanäle im System</th><td>{formatNumber(channelCount, 0)}</td></tr>
        <tr><th>Kanäle je Zelle</th><td>{formatNumber(perCell, 0)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select label="Clustergröße N" bind:value={clusterId} {options} />
    <Slider
      label="Zellradius R"
      bind:value={cellRadiusM}
      min={CELL_REUSE_LIMITS.cellRadiusM.min}
      max={CELL_REUSE_LIMITS.cellRadiusM.max}
      step={100}
      format={(v) => formatDistance(v, 1)}
      unitSymbol="m"
    />
    <Slider
      label="Pfadverlustexponent n"
      bind:value={pathLossExponent}
      min={CELL_REUSE_LIMITS.pathLossExponent.min}
      max={CELL_REUSE_LIMITS.pathLossExponent.max}
      step={0.1}
      format={(v) => formatNumber(v, 1)}
    />
    <Slider
      label="Kanäle im System"
      bind:value={channelCount}
      min={CELL_REUSE_LIMITS.channelCount.min}
      max={CELL_REUSE_LIMITS.channelCount.max}
      step={12}
      format={(v) => formatNumber(v, 0)}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Wiederverwendungsabstand D = R·√(3N)"
      value={formatDistance(distanceM, 1)}
      hint="D/R = {formatNumber(reuseRatio(cluster.n), 2)}"
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Gleichkanal-Störabstand C/I"
      value={formatPowerDb(cirDb, 1)}
      hint="{formatNumber(CO_CHANNEL_INTERFERERS, 0)} Störer im ersten Ring"
      copyable={false}
    />
    <ResultCard
      label="Kanäle je Zelle"
      value={formatNumber(perCell, 0)}
      hint="von {formatNumber(channelCount, 0)} im System"
      copyable={false}
    />
  {/snippet}

  {#snippet note()}
    <Callout tone="info" title="Der Handel hinter der Clustergröße">
      {cluster.noteDE} Ein größeres N vergrößert den Abstand gleichkanaliger Zellen und hebt den Störabstand, teilt die Kanäle
      aber auf mehr Zellen auf. Kapazität gewinnt man deshalb nicht über N, sondern über kleinere Zellen: Halber Radius bedeutet
      den vierfachen Wert an Zellen je Fläche — und D schrumpft im gleichen Maß mit.
    </Callout>
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    align-items: center;
  }

  .stage--split {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  }

  .stage > div {
    min-width: 0;
  }

  polygon {
    fill: var(--color-surface);
    stroke: var(--color-line);
  }

  .same {
    fill: var(--color-step-1);
  }

  .reuse {
    stroke: var(--color-ink);
    stroke-width: 1.5;
  }

  .radius {
    stroke: var(--color-ink);
    stroke-width: 3;
  }

  .dot {
    fill: var(--color-ink);
  }

  .compare {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-sm);
    font-variant-numeric: tabular-nums;
  }

  .compare caption {
    padding-bottom: 0.5rem;
    font-weight: 500;
    text-align: left;
  }

  .compare th,
  .compare td {
    padding: 0.375rem 0.5rem;
    border-bottom: 1px solid var(--color-line);
    font-weight: 400;
    text-align: right;
  }

  .compare th:first-child {
    text-align: left;
  }

  .compare thead th {
    color: var(--color-ink-muted);
  }

  .compare .current th,
  .compare .current td {
    font-weight: 600;
    background-color: var(--color-band);
  }
</style>
