<script lang="ts">
  /**
   * Radargleichung und Radarquerschnitt: links die Reichweite über der
   * Sendeleistung, rechts Ziele vom Insekt bis zum Schiff. Ein gewähltes Ziel
   * setzt σ und verschiebt damit die Gerade. Rechnung in RadarRangeModel.ts
   * (Formeln aus $lib/utils/radar, MIT Lincoln Laboratory, „The Radar Equation“).
   */
  import RadarRangeChart from '$lib/components/charts/RadarRangeChart.svelte';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { RCS_SOURCE_NOTE } from '$lib/data/constants';
  import {
    formatDistance,
    formatFrequency,
    formatNumber,
    formatLocaleNumber,
    formatPowerDbm,
    formatPowerWatts
  } from '$lib/utils/formatting';
  import {
    computeRadarRange,
    RADAR_RANGE_FREQUENCY_HZ,
    RADAR_RANGE_LIMITS,
    RADAR_RANGE_LOSS_DB
  } from './RadarRangeModel';
  import {
    DEFAULT_RCS_REFERENCE_ID,
    RCS_OBJECTS,
    findRcsObject,
    formatSquareMeters,
    rcsNote,
    rcsToDbsm,
    relativeRadarRange
  } from './RcsComparisonModel';
  import RcsTargetList from './RcsTargetList.svelte';

  /** Ab dieser Bühnenbreite stehen Diagramm und Ziele nebeneinander. */
  const SIDE_BY_SIDE = 900;

  let txPowerW = $state<number>(RADAR_RANGE_LIMITS.txPowerW.default);
  let antennaGainDbi = $state<number>(RADAR_RANGE_LIMITS.antennaGainDbi.default);
  let rcsM2 = $state<number>(RADAR_RANGE_LIMITS.rcsM2.default);
  let minPowerDbm = $state<number>(RADAR_RANGE_LIMITS.minPowerDbm.default);
  let referenceId = $state<string>(DEFAULT_RCS_REFERENCE_ID);
  /** Gewähltes Ziel; ein eigener Reglerwert hebt die Wahl auf. */
  let selectedId = $state<string | null>(DEFAULT_RCS_REFERENCE_ID);

  const result = $derived(computeRadarRange({ txPowerW, antennaGainDbi, rcsM2, minPowerDbm }));
  const rangeAt = $derived(
    (watts: number, rcs: number) =>
      computeRadarRange({ txPowerW: watts, antennaGainDbi, rcsM2: rcs, minPowerDbm }).rangeM
  );
  const selected = $derived(selectedId === null ? undefined : findRcsObject(selectedId));
  const reference = $derived(findRcsObject(referenceId) ?? RCS_OBJECTS[0]);
  const referenceOptions = RCS_OBJECTS.map((entry) => ({
    value: entry.id,
    label: `${entry.nameDE} (${formatSquareMeters(entry.rcsM2)})`
  }));

  function handleTargetSelect(id: string) {
    selectedId = id;
    rcsM2 = findRcsObject(id)?.rcsM2 ?? rcsM2;
  }
</script>

<WidgetFrame
  title="Radargleichung und Radarquerschnitt"
  description="Links die maximale Radarreichweite über der Sendeleistung, beide Achsen logarithmisch. Die Geraden steigen flach: Sechzehnfache Leistung verdoppelt die Reichweite. Ein größerer Radarquerschnitt verschiebt die Gerade nach oben. Rechts zwölf Ziele vom Insekt bis zum großen Schiff mit Radarquerschnitt und relativer Reichweite."
  footnote="Gerechnet für {formatFrequency(RADAR_RANGE_FREQUENCY_HZ, 1)} (S-Band, IEEE Std 521) und {formatNumber(
    RADAR_RANGE_LOSS_DB,
    0
  )} dB Systemverluste. Radarquerschnitte {RCS_SOURCE_NOTE}; breite Striche zeigen die Spanne."
  stacked
  interactive
>
  {#snippet children(stageWidth)}
    <div class="stage" class:stage--split={stageWidth >= SIDE_BY_SIDE}>
      <RadarRangeChart
        {txPowerW}
        {rcsM2}
        {rangeAt}
        powerRange={[RADAR_RANGE_LIMITS.txPowerW.min, RADAR_RANGE_LIMITS.txPowerW.max]}
        onpowerchange={(watts) => (txPowerW = watts)}
      />
      <RcsTargetList {selectedId} {referenceId} onselect={handleTargetSelect} />
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Eingestellter Fall</caption>
      <tbody>
        <tr><th scope="row">Sendeleistung</th><td>{formatPowerWatts(txPowerW, 0)}</td></tr>
        <tr><th scope="row">Antennengewinn</th><td>{formatNumber(antennaGainDbi, 0)} dBi</td></tr>
        <tr><th scope="row">Radarquerschnitt</th><td>{formatSquareMeters(rcsM2)}</td></tr>
        <tr><th scope="row">Empfindlichkeit</th><td>{formatPowerDbm(minPowerDbm, 0)}</td></tr>
        <tr><th scope="row">Wellenlänge</th><td>{formatNumber(result.wavelengthM * 100, 1)} cm</td></tr>
        <tr><th scope="row">Maximale Reichweite</th><td>{formatDistance(result.rangeM, 1)}</td></tr>
        <tr><th scope="row">Empfangsleistung dort</th><td>{formatPowerDbm(result.receivedAtMaxDbm, 1)}</td></tr>
        <tr>
          <th scope="row">Empfangsleistung auf halber Strecke</th>
          <td>{formatPowerDbm(result.receivedAtHalfDbm, 1)}</td>
        </tr>
      </tbody>
    </table>
    <table>
      <caption>Radarquerschnitte der Referenzziele</caption>
      <thead>
        <tr>
          <th scope="col">Ziel</th><th scope="col">Radarquerschnitt</th><th scope="col">dBsm</th>
          <th scope="col">Reichweite mit diesem Radar</th><th scope="col">Hinweis</th>
        </tr>
      </thead>
      <tbody>
        {#each RCS_OBJECTS as entry (entry.id)}
          <tr>
            <th scope="row">{entry.nameDE}</th>
            <td>{formatSquareMeters(entry.rcsM2)}</td>
            <td>{formatNumber(rcsToDbsm(entry.rcsM2), 1)}</td>
            <td>{formatDistance(rangeAt(txPowerW, entry.rcsM2), 1)}</td>
            <td>{rcsNote(entry) ?? '—'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Sendeleistung P_t"
      bind:value={txPowerW}
      min={RADAR_RANGE_LIMITS.txPowerW.min}
      max={RADAR_RANGE_LIMITS.txPowerW.max}
      scale="log"
      format={(v) => formatPowerWatts(v, 0)}
      unitSymbol="W"
    />
    <Slider
      label="Antennengewinn G"
      bind:value={antennaGainDbi}
      min={RADAR_RANGE_LIMITS.antennaGainDbi.min}
      max={RADAR_RANGE_LIMITS.antennaGainDbi.max}
      step={1}
      format={(v) => `${formatNumber(v, 0)} dBi`}
      unitSymbol="dBi"
    />
    <Slider
      label="Radarquerschnitt σ"
      bind:value={rcsM2}
      min={RADAR_RANGE_LIMITS.rcsM2.min}
      max={RADAR_RANGE_LIMITS.rcsM2.max}
      scale="log"
      format={formatSquareMeters}
      unitSymbol="Quadratmeter"
      onchange={() => (selectedId = null)}
    />
    <Slider
      label="Empfindlichkeit P_min"
      bind:value={minPowerDbm}
      min={RADAR_RANGE_LIMITS.minPowerDbm.min}
      max={RADAR_RANGE_LIMITS.minPowerDbm.max}
      step={1}
      format={(v) => formatPowerDbm(v, 0)}
      unitSymbol="dBm"
    />
    <Select label="Bezug der Reichweite" bind:value={referenceId} options={referenceOptions} />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Maximale Reichweite"
      value={formatDistance(result.rangeM, 1)}
      emphasis="hero"
      hint={selected ? `Ziel: ${selected.nameDE}` : 'eigener Radarquerschnitt'}
      copyable={false}
    />
    <ResultCard
      label="Für doppelte Reichweite nötig"
      value={formatPowerWatts(result.powerForDoubleRangeW, 0)}
      hint="16-fache Leistung (+12 dB) oder 6 dB mehr Antennengewinn"
      copyable={false}
    />
    <ResultCard
      label="Radarquerschnitt σ"
      value={formatSquareMeters(rcsM2)}
      secondary="{formatNumber(rcsToDbsm(rcsM2), 1)} dBsm"
      hint={selected && rcsNote(selected)}
      copyable={false}
    />
    <ResultCard
      label="Reichweite gegenüber {reference.nameDE}"
      value="× {formatLocaleNumber(Number(relativeRadarRange(rcsM2, reference.rcsM2).toPrecision(2)), { maxFrac: 3 })}"
      hint="vierte Wurzel aus dem Verhältnis der Querschnitte"
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.5rem 2rem;
  }

  .stage--split {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  }
</style>
