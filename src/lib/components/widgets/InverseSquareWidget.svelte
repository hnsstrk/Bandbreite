<script lang="ts">
  /**
   * Kugelausbreitung und Feldstärke: Die abgestrahlte Leistung verteilt sich auf
   * eine Fläche, die mit d² wächst. Links die wachsende Fläche, rechts
   * Leistungsdichte und Feldstärke über dem Abstand — dieselbe Gerade mit zwei
   * Achsen. Gerechnet wird in InverseSquareModel.ts und utils/fieldStrength.ts.
   */
  import { scaleLinear, scaleLog } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import {
    Axis,
    Cursor,
    Dimension,
    INITIAL_WIDTH,
    MARKER,
    Marks,
    Plot,
    SERIES,
    Series,
    measureText,
    plotFrame,
    shortLength,
    shortNumber,
    shortPower
  } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import {
    FIELD_STRENGTH_DISTANCES_M,
    computeFieldStrength,
    fieldStrengthDbuvPerM,
    fieldStrengthFromDensity
  } from '$lib/utils/fieldStrength';
  import {
    formatDistance,
    formatFixed,
    formatLocaleNumber,
    formatNumber,
    formatPowerDbm,
    formatPowerWatts
  } from '$lib/utils/formatting';
  import InverseSquareCone from './InverseSquareCone.svelte';
  import { DOUBLING_LOSS_DB, SPREADING_LIMITS, densityCurve, densityRange, sphereAreaM2 } from './InverseSquareModel';

  /** Ab dieser Bühnenbreite stehen Kegel und Kurve nebeneinander. */
  const SIDE_BY_SIDE = 860;
  const DISTANCE = SPREADING_LIMITS.distanceM;
  const DECADE = 10;
  const DECADE_LOSS = '−20 dB';

  let txPowerW = $state<number>(SPREADING_LIMITS.txPowerW.default);
  let gainDbi = $state<number>(SPREADING_LIMITS.gainDbi.default);
  let distanceM = $state<number>(DISTANCE.default);

  const formatDensity = (value: number) => `${shortPower(value)}/m²`;
  const formatArea = (m2: number) => (m2 >= 1e6 ? `${shortNumber(m2 / 1e6)} km²` : `${shortNumber(m2)} m²`);
  const formatField = (value: number) => {
    if (value >= 1) return `${shortNumber(value)} V/m`;
    return value >= 1e-3 ? `${shortNumber(value * 1e3)} mV/m` : `${shortNumber(value * 1e6)} µV/m`;
  };
  const formatLevel = (value: number) => `${formatFixed(value, 1)} dBµV/m`;

  const result = $derived(computeFieldStrength({ txPowerW, gainDbi, distanceM }));

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 330, left: 70, right: 44 }));
  const range = $derived(densityRange(result.eirpW));
  const x = $derived(scaleLog([DISTANCE.min, DISTANCE.max], [frame.left, frame.right]));
  const y = $derived(scaleLog(range, [frame.bottom, frame.top]));
  /** Dieselbe Achse als Feldstärkepegel: 10 dB je Dekade der Leistungsdichte */
  const level = $derived(
    scaleLinear(
      range.map((density) => fieldStrengthDbuvPerM(fieldStrengthFromDensity(density))),
      [frame.bottom, frame.top]
    )
  );
  const lines = $derived([
    {
      id: 'density',
      color: SERIES[0],
      points: densityCurve(txPowerW, gainDbi, DISTANCE.min, DISTANCE.max).map((point) => ({
        x: point.distanceM,
        y: point.densityWPerM2
      }))
    }
  ]);
  /** Steigungsdreieck über eine Dekade, abseits des Arbeitspunkts */
  const slope = $derived.by(() => {
    // Auf schmaler Bühne rückt es nach links, damit „−20 dB“ vor der rechten Achse endet.
    const last = x.invert(frame.right - measureText(DECADE_LOSS, 12, 500) - 12) / DECADE;
    const from = distanceM < 300 ? Math.min(2000, last) : 3;
    const density = computeFieldStrength({ txPowerW, gainDbi, distanceM: from }).powerDensityW;
    return { from, to: from * DECADE, high: density, low: density / DECADE ** 2 };
  });
  const slopeText = $derived(
    x(slope.to) - x(slope.from) > measureText('Abstand ×10', 12, 500) + 12 ? 'Abstand ×10' : '×10'
  );
</script>

<WidgetFrame
  title="Kugelausbreitung und Feldstärke"
  description="Links fällt dieselbe Leistung im einfachen, doppelten und dreifachen Abstand auf ein, vier und neun gleich große Felder. Rechts sinken Leistungsdichte und Feldstärke über dem Abstand als Gerade: zehnfacher Abstand kostet 20 Dezibel, doppelter 6 Dezibel."
  interactive
  footnote="Es geht keine Leistung verloren, sie verteilt sich nur auf eine größere Fläche (ITU-R P.525). Gültig im Freiraum und im Fernfeld in Hauptstrahlrichtung; dicht an der Antenne gilt die Formel nicht."
>
  {#snippet children(stageWidth)}
    <div class="stage" class:stage--split={stageWidth >= SIDE_BY_SIDE}>
      <div><InverseSquareCone {distanceM} /></div>
      <div>
        <Plot {frame} bind:width>
          <Axis scale={level} side="right" format={(v) => formatLocaleNumber(v)} title="E in dBµV/m" grid={false} />
          <Axis scale={y} side="left" format={shortPower} title="Leistungsdichte S je m²" />
          <Axis scale={x} side="bottom" format={shortLength} title="Abstand" />
          <Series {x} {y} {lines} />
          <Dimension from={x(slope.from)} to={x(slope.to)} at={y(slope.high)} label={slopeText} />
          <Dimension axis="y" from={y(slope.high)} to={y(slope.low)} at={x(slope.to)} label={DECADE_LOSS} />
          <Cursor scale={x} bind:value={distanceM} label="Abstand" format={shortLength} />
          <Marks
            items={[
              {
                id: 'current',
                x: x(distanceM),
                y: y(result.powerDensityW),
                text: formatField(result.fieldVPerM),
                color: MARKER,
                r: 5
              }
            ]}
          />
        </Plot>
      </div>
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Eingestellter Fall</caption>
      <tbody>
        <tr><th scope="row">Sendeleistung P</th><td>{formatPowerWatts(txPowerW, 3)}</td></tr>
        <tr><th scope="row">Antennengewinn G</th><td>{formatNumber(gainDbi, 1)} dBi</td></tr>
        <tr>
          <th scope="row">EIRP</th><td>{formatPowerWatts(result.eirpW, 2)} · {formatPowerDbm(result.eirpDbm, 1)}</td>
        </tr>
        <tr>
          <th scope="row">ERP</th><td>{formatPowerWatts(result.erpW, 2)} · {formatPowerDbm(result.erpDbm, 1)}</td>
        </tr>
        <tr><th scope="row">Kugelfläche 4π·d²</th><td>{formatArea(sphereAreaM2(distanceM))}</td></tr>
        <tr><th scope="row">Magnetische Feldstärke H</th><td>{formatNumber(result.magneticAPerM * 1e3, 3)} mA/m</td></tr
        >
        <tr><th scope="row">Verlust je Abstandsverdopplung</th><td>{formatFixed(DOUBLING_LOSS_DB, 2)} dB</td></tr>
      </tbody>
    </table>
    <table>
      <caption>Dieselbe Anlage in anderen Abständen</caption>
      <thead>
        <tr>
          <th scope="col">Abstand</th><th scope="col">Leistungsdichte</th><th scope="col">Feldstärke</th>
          <th scope="col">Pegel</th>
        </tr>
      </thead>
      <tbody>
        {#each FIELD_STRENGTH_DISTANCES_M as d (d)}
          {@const row = computeFieldStrength({ txPowerW, gainDbi, distanceM: d })}
          <tr>
            <th scope="row">{shortLength(d)}</th>
            <td>{formatDensity(row.powerDensityW)}</td>
            <td>{formatField(row.fieldVPerM)}</td>
            <td>{formatLevel(row.fieldDbuvPerM)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Sendeleistung P"
      bind:value={txPowerW}
      min={SPREADING_LIMITS.txPowerW.min}
      max={SPREADING_LIMITS.txPowerW.max}
      scale="log"
      format={(v) => shortPower(v)}
      unitSymbol="W"
    />
    <Slider
      label="Antennengewinn G"
      bind:value={gainDbi}
      min={SPREADING_LIMITS.gainDbi.min}
      max={SPREADING_LIMITS.gainDbi.max}
      step={0.5}
      format={(v) => `${formatNumber(v, 1)} dBi`}
      unitSymbol="dBi"
    />
    <Slider
      label="Abstand d"
      bind:value={distanceM}
      min={DISTANCE.min}
      max={DISTANCE.max}
      scale="log"
      format={(v) => formatDistance(v, 1)}
      unitSymbol="m"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Feldstärke E = √(S·Z₀)"
      value={formatField(result.fieldVPerM)}
      secondary={formatLevel(result.fieldDbuvPerM)}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard label="Leistungsdichte S = EIRP/(4π·d²)" value={formatDensity(result.powerDensityW)} copyable={false} />
    <ResultCard
      label="EIRP = P·G"
      value={shortPower(result.eirpW)}
      secondary={formatPowerDbm(result.eirpDbm, 1)}
      copyable={false}
    />
    <ResultCard
      label="ERP, bezogen auf den Dipol"
      value={shortPower(result.erpW)}
      hint="2,15 dB unter dem EIRP"
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
  }

  .stage--split {
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr);
  }

  .stage > div {
    min-width: 0;
  }
</style>
