<script lang="ts">
  /**
   * Bandbreiten der Betriebsarten auf einer logarithmischen Achse, dazu der
   * Vorteil im Störabstand gegenüber SSB. Rechnung in ModeBandwidthModel.ts.
   */
  import { scaleLog } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { Axis, INITIAL_WIDTH, Plot, Threshold, plotFrame, shortFrequency } from '$lib/components/plot';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { formatPowerDb } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';
  import {
    findMode,
    noiseAdvantageDb,
    referenceBandwidthHz,
    AMATEUR_MODES,
    MODE_AXIS_HZ,
    REFERENCE_MODE_ID
  } from './ModeBandwidthModel';

  const TOP = 14;
  const BAR_HEIGHT = 16;
  /** Zeilenhöhe; schmal steht der Name über dem Balken. */
  const ROW = { wide: 32, compact: 46 };

  let selectedId = $state('ft8');

  const selected = $derived(findMode(selectedId) ?? AMATEUR_MODES[0]);
  const referenceHz = referenceBandwidthHz();
  const advantage = (bandwidthHz: number) => formatPowerDb(noiseAdvantageDb(bandwidthHz, referenceHz), 1, true);
  const modeOptions = AMATEUR_MODES.map((mode) => ({
    value: mode.id,
    label: `${mode.label} (${shortFrequency(mode.bandwidthHz)})`
  }));

  let width = $state(INITIAL_WIDTH);
  const compact = $derived(plotFrame(width).compact);
  const rowHeight = $derived(compact ? ROW.compact : ROW.wide);
  const frame = $derived(
    plotFrame(width, {
      height: TOP + AMATEUR_MODES.length * rowHeight + 50,
      top: TOP,
      left: compact ? 14 : 158,
      right: compact ? 16 : 150,
      bottom: 50
    })
  );
  const x = $derived(scaleLog(MODE_AXIS_HZ, [frame.left, frame.right]));
  const rows = $derived(
    AMATEUR_MODES.map((mode, index) => ({
      ...mode,
      top: frame.top + index * rowHeight + (compact ? 22 : 8),
      end: x(mode.bandwidthHz),
      value: `${shortFrequency(mode.bandwidthHz)} · ${mode.id === REFERENCE_MODE_ID ? 'Bezug' : advantage(mode.bandwidthHz)}`
    }))
  );
</script>

<WidgetFrame
  title="Bandbreite der Betriebsarten"
  description="Eine Zeile je Betriebsart auf einer gemeinsamen logarithmischen Achse von 10 Hertz bis 10 Megahertz. Rechts daneben stehen die belegte Bandbreite und der Vorteil im Störabstand gegenüber Sprechfunk in Einseitenbandmodulation."
  footnote="Logarithmische Achse: Gleich lange Stücke bedeuten das gleiche Verhältnis. Der Vorteil gilt bei gleicher Sendeleistung und gleichem Rauschpegel je Hertz. Bandbreiten nach IARU-Region-1-Bandplan, WSJT-X User Guide und AFuV Anlage 1."
>
  <Plot {frame} bind:width>
    <Axis scale={x} side="bottom" format={shortFrequency} title="Belegte Bandbreite" />
    {#each rows as row (row.id)}
      <g class:selected={row.id === selectedId}>
        <rect x={frame.left} y={row.top} width={row.end - frame.left} height={BAR_HEIGHT} />
      </g>
    {/each}
    <Threshold scale={x} axis="x" value={referenceHz} label="Bezug SSB" />
    {#each rows as row (row.id)}
      {@const tone = row.id === selectedId ? 'strong' : 'plain'}
      {#if compact}
        <SceneLabel x={frame.left} y={row.top - 5} {tone} text={row.label} />
        <SceneLabel x={frame.right} y={row.top - 5} anchor="end" {tone} text={row.value} />
      {:else}
        <SceneLabel x={0} y={row.top + 12.5} {tone} text={row.label} />
        <SceneLabel x={frame.right + 14} y={row.top + 12.5} {tone} text={row.value} />
      {/if}
    {/each}
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Bandbreite und Störabstand der Betriebsarten</caption>
      <thead>
        <tr><th>Betriebsart</th><th>Bandbreite</th><th>Vorteil gegenüber SSB</th></tr>
      </thead>
      <tbody>
        {#each AMATEUR_MODES as mode (mode.id)}
          <tr>
            <td>{mode.label}</td>
            <td>{shortFrequency(mode.bandwidthHz)}</td>
            <td>{advantage(mode.bandwidthHz)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select label="Betriebsart" bind:value={selectedId} options={modeOptions} />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="{selected.label}: belegte Bandbreite"
      value={shortFrequency(selected.bandwidthHz)}
      hint={selected.kindDE}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Vorteil im Störabstand gegenüber SSB"
      value={advantage(selected.bandwidthHz)}
      hint={selected.bandwidthHz < referenceHz
        ? 'der schmalere Empfänger nimmt weniger Rauschen auf'
        : selected.bandwidthHz > referenceHz
          ? 'der breitere Empfänger nimmt mehr Rauschen auf'
          : 'Bezugsgröße'}
      copyable={false}
    />
  {/snippet}

  {#snippet note()}
    <Callout tone="info" title={selected.label}>
      {selected.noteDE}
    </Callout>
  {/snippet}
</WidgetFrame>

<style>
  rect {
    fill: var(--color-rest);
    fill-opacity: 0.55;
  }

  .selected rect {
    fill: var(--color-series-1);
    fill-opacity: 1;
  }
</style>
